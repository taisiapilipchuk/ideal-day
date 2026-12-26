from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from sqlalchemy.exc import IntegrityError
from schemas import (
    UserCreate,
    UserResponse,
    UserLogin,
    TaskCreate,
    TaskUpdate,
    TaskResponse,
)
import crud
from auth import create_access_token, get_current_user
from models import User
from datetime import date
from biorhythm import calculate_biorhythm
from recommendations import generate_recommendations
from scheduler import create_schedule

app = FastAPI()


@app.get("/")
def home():
    return {"message": "Ideal Day backend is working!"}


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


# ---------- Пользователи ----------

@app.get("/api/users/me", response_model=UserResponse)
def get_current_user_info(
    user_id: int = Depends(get_current_user), db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    return user


@app.get("/api/search")
def search_users(name: str):
    return {"search_name": name}


@app.post("/api/register", response_model=UserResponse, status_code=201)
def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    if crud.get_user_by_email(db, user_data.email):
        raise HTTPException(status_code=400, detail="Email уже занят")

    if crud.get_user_by_username(db, user_data.username):
        raise HTTPException(status_code=400, detail="Имя пользователя уже занято")

    try:
        return crud.create_user(db, user_data)
    except IntegrityError as exc:
        if getattr(exc.orig, "pgcode", None) == "23505":
            raise HTTPException(400, "Email или имя пользователя уже заняты") from exc
        raise


@app.post("/api/login")
def login_user(user_data: UserLogin, db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, user_data.email)

    if not user or not crud.verify_password(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    access_token = create_access_token({"sub": str(user.id)})

    return {"access_token": access_token, "token_type": "bearer"}


# ---------- Биоритмы ----------

@app.get("/api/biorhythm")
def get_biorhythm(
    target_date: date | None = None,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if target_date is None:
        target_date = date.today()

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    result = crud.get_biorhythm_cache(db, user_id, target_date)

    if result is None:
        values = calculate_biorhythm(user.birth_date, target_date)

        result = crud.save_biorhythm_cache(
            db,
            user_id,
            target_date,
            values["physical"],
            values["emotional"],
            values["intellectual"],
        )

    return {
        "date": result.date,
        "physical": result.physical,
        "emotional": result.emotional,
        "intellectual": result.intellectual,
    }


@app.get("/api/recommendations")
def get_recommendations(
    target_date: date | None = None,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if target_date is None:
        target_date = date.today()

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    biorhythm = crud.get_biorhythm_cache(db, user_id, target_date)

    if biorhythm is None:
        values = calculate_biorhythm(user.birth_date, target_date)

        biorhythm = crud.save_biorhythm_cache(
            db,
            user_id,
            target_date,
            values["physical"],
            values["emotional"],
            values["intellectual"],
        )

    recommendations = generate_recommendations(
        {
            "physical": biorhythm.physical,
            "emotional": biorhythm.emotional,
            "intellectual": biorhythm.intellectual,
        }
    )

    return {
        "date": target_date,
        "recommendations": recommendations,
    }


# ---------- Задачи ----------

@app.get("/api/tasks", response_model=list[TaskResponse])
def get_tasks(
    target_date: date | None = None,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if target_date:
        return crud.get_tasks_by_date(db, user_id, target_date)

    return crud.get_all_tasks(db, user_id)


def validate_interval(start_time, end_time, deadline_time, duration):
    def minutes(value):
        return value.hour * 60 + value.minute

    if start_time is None:
        if end_time is not None:
            raise HTTPException(422, "Для окончания укажите начало задачи")
        return
    start = minutes(start_time)
    end = minutes(end_time) if end_time else start + duration
    if end <= start or end > 1440 or (deadline_time and end > minutes(deadline_time)):
        raise HTTPException(422, "Некорректный интервал или превышен дедлайн")


@app.post("/api/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    task_data: TaskCreate,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    validate_interval(task_data.start_time, task_data.end_time, task_data.deadline_time, task_data.duration)
    return crud.create_task(db, user_id, task_data)


@app.get("/api/tasks/schedule")
def get_task_schedule(
    target_date: date,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tasks = crud.get_tasks_by_date(db, user_id, target_date)

    schedule = create_schedule(tasks)

    return {"date": target_date, "schedule": schedule}


@app.get("/api/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = crud.get_task(db, user_id, task_id)

    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    return task


@app.patch("/api/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = crud.get_task(db, user_id, task_id)

    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    fields = {"start_time", "end_time", "duration", "deadline_time"}
    if fields & task_data.model_fields_set:
        interval = {key: getattr(task, key) for key in fields}
        interval.update(task_data.model_dump(include=fields, exclude_unset=True))
        validate_interval(**interval)
    return crud.update_task(db, task, task_data)


@app.delete("/api/tasks/{task_id}")
def delete_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = crud.get_task(db, user_id, task_id)

    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    crud.delete_task(db, task)

    return {"message": "Задача успешно удалена"}
