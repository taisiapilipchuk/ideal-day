from datetime import date, datetime, timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from pwdlib import PasswordHash

from models import (
    User,
    Task,
    BiorhythmLog,
    UserSettings,
    Notification,
)
from schemas import UserCreate, TaskCreate, TaskUpdate

password_hash = PasswordHash.recommended()


# ---------- Валидация задач ----------


def validate_task_times(
    start_time,
    end_time,
    deadline_time,
    duration,
):
    if duration is None or duration <= 0:
        raise ValueError("Продолжительность задачи должна быть больше нуля")

    if end_time is not None and start_time is None:
        raise ValueError("Нельзя указать время окончания без времени начала")

    if start_time is None:
        return

    start_datetime = datetime.combine(date.today(), start_time)

    if end_time is not None:
        end_datetime = datetime.combine(date.today(), end_time)

        if end_datetime <= start_datetime:
            raise ValueError("Время окончания должно быть позже времени начала")
    else:
        end_datetime = start_datetime + timedelta(minutes=duration)

    if end_datetime.date() != start_datetime.date():
        raise ValueError("Задача не может завершаться на следующий день")

    if deadline_time is not None:
        deadline_datetime = datetime.combine(
            date.today(),
            deadline_time,
        )

        if end_datetime > deadline_datetime:
            raise ValueError("Время окончания задачи не может быть позже дедлайна")


# ---------- Пользователи ----------


def get_user_by_email(db: Session, email: str):
    return db.query(User).filter(User.email == email).first()


def get_user_by_username(db: Session, username: str):
    return db.query(User).filter(User.username == username).first()


def create_user(db: Session, user_data: UserCreate):
    hashed_password = password_hash.hash(user_data.password)

    user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password,
        birth_date=user_data.birth_date,
        chronotype=user_data.chronotype,
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    except Exception:
        db.rollback()
        raise


def verify_password(plain_password: str, hashed_password: str):
    return password_hash.verify(plain_password, hashed_password)


# ---------- Задачи ----------


def get_tasks_by_date(db: Session, user_id: int, target_date: date):
    return (
        db.query(Task)
        .filter(
            Task.user_id == user_id,
            Task.due_date == target_date,
        )
        .all()
    )


def get_all_tasks(db: Session, user_id: int):
    return db.query(Task).filter(Task.user_id == user_id).all()


def get_task(db: Session, user_id: int, task_id: int):
    return (
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.user_id == user_id,
        )
        .first()
    )


def create_task(db: Session, user_id: int, task_data: TaskCreate):
    data = task_data.model_dump()

    validate_task_times(
        start_time=data["start_time"],
        end_time=data["end_time"],
        deadline_time=data["deadline_time"],
        duration=data["duration"],
    )

    task = Task(user_id=user_id, **data)

    try:
        db.add(task)
        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def update_task(db: Session, task: Task, task_data: TaskUpdate):
    changes = task_data.model_dump(exclude_unset=True)

    updated_values = {
        "start_time": task.start_time,
        "end_time": task.end_time,
        "deadline_time": task.deadline_time,
        "duration": task.duration,
    }

    updated_values.update(changes)

    validate_task_times(
        start_time=updated_values["start_time"],
        end_time=updated_values["end_time"],
        deadline_time=updated_values["deadline_time"],
        duration=updated_values["duration"],
    )

    try:
        for key, value in changes.items():
            setattr(task, key, value)

        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def delete_task(db: Session, task: Task):
    try:
        db.delete(task)
        db.commit()
    except Exception:
        db.rollback()
        raise


# ---------- Биоритмы ----------


def get_biorhythm_cache(db: Session, user_id: int, target_date: date):
    return (
        db.query(BiorhythmLog)
        .filter(
            BiorhythmLog.user_id == user_id,
            BiorhythmLog.date == target_date,
        )
        .first()
    )


def save_biorhythm_cache(
    db: Session,
    user_id: int,
    target_date: date,
    physical: float,
    emotional: float,
    intellectual: float,
):
    log = BiorhythmLog(
        user_id=user_id,
        date=target_date,
        physical=physical,
        emotional=emotional,
        intellectual=intellectual,
    )

    try:
        db.add(log)
        db.commit()
        db.refresh(log)
        return log
    except IntegrityError:
        db.rollback()

        existing_log = get_biorhythm_cache(db, user_id, target_date)

        if existing_log is not None:
            return existing_log

        raise
    except Exception:
        db.rollback()
        raise


# ---------- Настройки пользователя ----------


def get_or_create_user_settings(db: Session, user_id: int):
    settings = db.query(UserSettings).filter(UserSettings.user_id == user_id).first()

    if settings is not None:
        return settings

    settings = UserSettings(user_id=user_id)

    try:
        db.add(settings)
        db.commit()
        db.refresh(settings)
        return settings
    except IntegrityError:
        db.rollback()

        existing_settings = (
            db.query(UserSettings).filter(UserSettings.user_id == user_id).first()
        )

        if existing_settings is not None:
            return existing_settings

        raise
    except Exception:
        db.rollback()
        raise


def update_user_settings(db: Session, user_id: int, settings_data):
    settings = get_or_create_user_settings(db, user_id)

    try:
        changes = settings_data.model_dump(exclude_unset=True)

        for key, value in changes.items():
            if value is not None:
                setattr(settings, key, value)

        db.commit()
        db.refresh(settings)
        return settings
    except Exception:
        db.rollback()
        raise


# ---------- Уведомления ----------


def get_user_notifications(db: Session, user_id: int):
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .all()
    )


def get_notification(db: Session, user_id: int, notification_id: int):
    return (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == user_id,
        )
        .first()
    )


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notification_type: str = "general",
    task_id: int | None = None,
):
    notification = Notification(
        user_id=user_id,
        task_id=task_id,
        title=title,
        message=message,
        notification_type=notification_type,
    )

    try:
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification
    except Exception:
        db.rollback()
        raise


def mark_notification_read(db: Session, notification: Notification):
    try:
        notification.is_read = True
        db.commit()
        db.refresh(notification)
        return notification
    except Exception:
        db.rollback()
        raise


def mark_all_notifications_read(db: Session, user_id: int):
    try:
        (
            db.query(Notification)
            .filter(
                Notification.user_id == user_id,
                Notification.is_read.is_(False),
            )
            .update(
                {"is_read": True},
                synchronize_session=False,
            )
        )

        db.commit()
    except Exception:
        db.rollback()
        raise
