"""Run only against a dedicated local cluster with an ideal_test admin."""
import os
import secrets
import socket
import threading
import time
import httpx
import jwt
import uvicorn
from unittest.mock import patch
from sqlalchemy.exc import IntegrityError, OperationalError
from datetime import date
from concurrent.futures import ThreadPoolExecutor

import psycopg2
from fastapi.testclient import TestClient

if __name__ != "__main__":
    raise RuntimeError("Run regression.py as a standalone script")

name = "ideal_reg_" + secrets.token_hex(6)
os.environ.update(DB_NAME=name, DB_HOST="127.0.0.1", DB_PORT="57489",
                  DB_USER="ideal_test", DB_PASSWORD=os.environ["IDEAL_TEST_PASSWORD"],
                  SECRET_KEY=secrets.token_hex(32), ALGORITHM="HS256",
                  ACCESS_TOKEN_EXPIRE_MINUTES="15", PYTHON_DOTENV_DISABLED="1")
admin = psycopg2.connect(host="127.0.0.1", port=57489, user="ideal_test",
                         password=os.environ["DB_PASSWORD"], dbname="postgres")
admin.autocommit = True
admin.cursor().execute("CREATE DATABASE " + name)
admin.close()

from init_db import init_db
from main import app
from database import SessionLocal
from models import BiorhythmLog, Task
from auth import create_access_token

init_db()
client = TestClient(app, raise_server_exceptions=False)
failed = []


def check(label, ok):
    print("PASS" if ok else "FAIL", label)
    if not ok:
        failed.append(label)


def req(method, path, data=None, token=None):
    headers = {"Authorization": "Bearer " + token} if token else {}
    return client.request(method, "/api/" + path, headers=headers, json=data)


def call(method, path, code=200, data=None, token=None):
    response = req(method, path, data, token)
    if response.status_code != code:
        raise AssertionError((method, path, response.status_code))
    return response.json()


check("health", call("GET", "health") == {"status": "ok"})
password = secrets.token_hex(12)
user = dict(username="first", email="a@example.org", password=password,
            birth_date="2000-02-29", chronotype="owl")
for field, bad in [("birth_date", "2099-01-01"), ("chronotype", "x"),
                   ("username", "  "), ("email", "bad"), ("password", "")]:
    check("register_" + field, req("POST", "register", data={**user, field: bad}).status_code == 422)


def register(data):
    result = call("POST", "register", 201, data)
    assert "hashed_password" not in result and "password" not in result
    token = call("POST", "login", data=dict(email=data["email"], password=password))["access_token"]
    assert call("GET", "users/me", token=token) == result
    return result, token


profile, a = register(user)
check("profile", profile["birth_date"] == user["birth_date"] and profile["chronotype"] == "owl")
other = dict(user, username="second", email="b@example.org", chronotype="lark")
_, b = register(other)
check("duplicate", req("POST", "register", data=user).status_code == 400)
check("login_bad", req("POST", "login", data=dict(email=user["email"], password="bad")).status_code == 401)
expired = jwt.encode({"sub":str(profile["id"]), "exp":1}, os.environ["SECRET_KEY"], algorithm="HS256")
check("expired", req("GET", "users/me", token=expired).status_code == 401)
for label, token in [("missing", None), ("invalid", "invalid"), ("subject", create_access_token({"sub":"x"})),
                     ("unknown", create_access_token({"sub":"2147483647"}))]:
    check(label, req("GET", "tasks", token=token).status_code == 401)

day = "2031-01-05"
task = dict(title="demo", task_type="Интеллект", priority=2, duration=30,
            deadline_time="12:00", due_date=day)
item = call("POST", "tasks", 201, task, a)
path = "tasks/" + str(item["id"])
check("create_read", item["user_id"] == profile["id"] and item["task_type"] == task["task_type"]
      and call("GET", path, token=a) == item)
check("list", call("GET", "tasks?target_date="+day, token=a) == [item]
      and call("GET", "tasks?target_date=2031-01-06", token=a) == [])
check("ownership", call("GET", "tasks", token=b) == [] and
      all(req(m, path, data=d, token=b).status_code == 404 for m,d in
          [("GET",None), ("PATCH",{"title":"other"}), ("DELETE",None)]))
schedule = "tasks/schedule?target_date=" + day


def plan():
    return call("GET", schedule, token=a)["schedule"]


check("auto", plan()[0]["start_time"] == "09:00" and item["start_time"] is None)
fixed = call("POST", "tasks", 201, dict(task, start_time="09:00", end_time="09:30"), a)
call("POST", "tasks", 201, dict(task, start_time="09:15", end_time="09:45"), a)
check("conflict", [x["start_time"] for x in plan()] == ["09:00", "09:30"])
call("PATCH", path, data=dict(title="changed", deadline_time=None, is_completed=True), token=a)
saved = call("GET", path, token=a)
check("patch_status", saved["is_completed"] and saved["deadline_time"] is None
      and saved["title"] == "changed" and len(plan()) == 1)
call("PATCH", path, data=dict(is_completed=False), token=a)
check("reopen", len(plan()) == 2)
for label, change in [("null", dict(title=None)), ("blank", dict(title=" ")),
                      ("priority", dict(priority=4)), ("duration", dict(duration=0)),
                      ("overflow", dict(duration=2**32)), ("zone", dict(deadline_time="10:00+05:00")),
                      ("end_only", dict(end_time="11:00")), ("date", dict(due_date="2031-02-29"))]:
    check(label, req("PATCH", path, data=change, token=a).status_code == 422)
fixed_path = "tasks/" + str(fixed["id"])
check("merged", req("PATCH", fixed_path, data={"start_time":"10:00"}, token=a).status_code == 422)
check("deadline", req("POST", "tasks", data=dict(task, start_time="11:50"), token=a).status_code == 422)
check("unchanged", call("GET", fixed_path, token=a) == fixed)
check("minute", req("POST", "tasks", data=dict(task, start_time="09:00:35"), token=a).status_code == 422)
check("nullable", all(req("PATCH", path, data={field:None}, token=a).status_code == 422
      for field in ("duration","priority","due_date","is_completed","task_type")))
call("DELETE", path, token=a)
check("delete", req("GET", path, token=a).status_code == 404)
check("today", call("GET", "biorhythm", token=a)["date"] == date.today().isoformat())
url = "biorhythm?target_date=" + day
with ThreadPoolExecutor(8) as pool:
    responses = list(pool.map(lambda _: req("GET", url, token=a), range(8)))
with SessionLocal() as db:
    check("cache", all(r.status_code == 200 for r in responses)
          and db.query(BiorhythmLog).filter_by(user_id=profile["id"], date=date.fromisoformat(day)).count() == 1)
forecast = call("GET", url, token=a)
from crud import save_biorhythm_cache
with SessionLocal() as db:
    cached = save_biorhythm_cache(db, profile["id"], date.fromisoformat(day), 101, 101, 101)
    check("cache_repeat", cached.physical == forecast["physical"])
check("forecast", forecast["date"] == day and all(abs(forecast[k]) <= 100 for k in
      ("physical","emotional","intellectual")))
check("recommendations", len(call("GET", "recommendations?target_date="+day, token=a)["recommendations"]) == 3)
check("bad_date", req("GET", "biorhythm?target_date=2030-02-29", token=a).status_code == 422)
with SessionLocal() as db:
    db.add(Task(user_id=-1, title="fk", due_date=date.today()))
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        check("fk_rollback", exc.orig.pgcode == "23503" and db.query(Task).filter_by(user_id=-1).count() == 0)
    else:
        check("fk_rollback", False)

race = dict(user, username="race", email="race@example.org", chronotype="pigeon")
with ThreadPoolExecutor(2) as pool:
    codes = list(pool.map(lambda _: req("POST", "register", data=race).status_code, range(2)))
check("race", sorted(codes) == [201, 400])
with patch("database.engine.connect", side_effect=OperationalError(None, None, Exception())):
    check("outage", req("GET", "tasks", token=a).status_code == 503)
check("recovery", req("GET", "tasks", token=a).status_code == 200)

# Exercise a real HTTP socket in addition to the in-process ASGI requests.
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(app, log_level="error"))
    thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
    thread.start()
    try:
        for _ in range(100):
            if server.started:
                break
            time.sleep(0.05)
        with httpx.Client(base_url=f"http://127.0.0.1:{port}", trust_env=False) as http:
            check("live", http.get("/").status_code == 200 and http.get("/api/health").json() == {"status":"ok"}
                  and http.get("/api/search?name=test").json() == {"search_name":"test"}
                  and http.get("/api/users/me", headers={"Authorization": "Bearer "+a}).json() == profile)
    finally:
        server.should_exit = True
        thread.join(5)
if failed:
    raise SystemExit(1)
