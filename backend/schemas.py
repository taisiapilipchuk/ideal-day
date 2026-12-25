from datetime import date, time, datetime, timedelta
from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    EmailStr,
    model_validator,
    field_validator,
)

# ---------- Пользователи ----------

Chronotype = Literal[
    "lark",
    "leaning_lark",
    "pigeon",
    "leaning_owl",
    "owl",
]

TaskType = Literal[
    "intellectual",
    "physical",
    "creative",
    "communication",
    "routine",
    "rest",
]


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    birth_date: date
    chronotype: Chronotype

    @field_validator("username", mode="before")
    @classmethod
    def clean_username(cls, value):
        if isinstance(value, str):
            value = value.strip()
        return value

    @field_validator("birth_date")
    @classmethod
    def validate_birth_date(cls, value):
        if value > date.today():
            raise ValueError("Дата рождения не может быть в будущем")
        return value


class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr
    birth_date: date
    chronotype: Chronotype

    model_config = {"from_attributes": True}


class UserLogin(BaseModel):
    email: EmailStr
    password: str


# ---------- Задачи ----------


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=1000)
    task_type: TaskType = "routine"
    duration: int = Field(default=30, gt=0)
    due_date: date
    deadline_time: time | None = None
    start_time: time | None = None
    end_time: time | None = None
    priority: int = Field(default=1, ge=1, le=5)

    @model_validator(mode="after")
    def validate_task_times(self):
        if (
            self.start_time is not None
            and self.end_time is not None
            and self.end_time <= self.start_time
        ):
            raise ValueError("Время окончания должно быть позже времени начала")

        if self.start_time is not None:
            calculated_end = self.end_time

            if calculated_end is None:
                start_datetime = datetime.combine(
                    self.due_date,
                    self.start_time,
                )
                calculated_end = (
                    start_datetime + timedelta(minutes=self.duration)
                ).time()

            if self.deadline_time is not None and calculated_end > self.deadline_time:
                raise ValueError("Время окончания задачи не может быть позже дедлайна")

        return self


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=1000)
    task_type: TaskType | None = None
    duration: int | None = Field(default=None, gt=0)
    due_date: date | None = None
    deadline_time: time | None = None
    start_time: time | None = None
    end_time: time | None = None
    is_completed: bool | None = None
    priority: int | None = Field(default=None, ge=1, le=5)

    @model_validator(mode="before")
    @classmethod
    def reject_null_required_fields(cls, data):
        required_fields = {
            "title",
            "task_type",
            "duration",
            "due_date",
            "is_completed",
            "priority",
        }

        if isinstance(data, dict):
            for field in required_fields:
                if field in data and data[field] is None:
                    raise ValueError(f"Поле '{field}' не может быть null")

        return data


class TaskResponse(BaseModel):
    id: int
    user_id: int
    title: str
    description: str | None
    task_type: str
    duration: int
    due_date: date
    deadline_time: time | None
    start_time: time | None
    end_time: time | None
    is_completed: bool
    priority: int

    model_config = {"from_attributes": True}


# ---------- Настройки пользователя ----------


class UserSettingsUpdate(BaseModel):
    notifications_enabled: bool | None = None
    task_reminders_enabled: bool | None = None
    recommendation_notifications_enabled: bool | None = None
    reminder_minutes_before: int | None = Field(
        default=None,
        ge=1,
        le=1440,
    )


class UserSettingsResponse(BaseModel):
    notifications_enabled: bool
    task_reminders_enabled: bool
    recommendation_notifications_enabled: bool
    reminder_minutes_before: int

    model_config = {"from_attributes": True}


# ---------- Уведомления ----------


class NotificationResponse(BaseModel):
    id: int
    task_id: int | None
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}
