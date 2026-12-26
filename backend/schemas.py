from typing import Annotated, Literal
from pydantic import AfterValidator, BaseModel, Field, field_validator, model_validator
from email_validator import validate_email
from datetime import date, time

NonBlank = Annotated[str, Field(pattern=r"\S")]
Duration = Annotated[int, Field(gt=0, le=2147483647)]


def local_minute(value: time):
    if value.tzinfo or value.second or value.microsecond:
        raise ValueError("Укажите местное время с точностью до минуты")
    return value


LocalTime = Annotated[time, AfterValidator(local_minute)]
Priority = Annotated[int, Field(ge=1, le=3)]

# ---------- Пользователи ----------


class UserCreate(BaseModel):
    username: NonBlank
    email: str
    password: NonBlank
    birth_date: date
    chronotype: Literal["lark", "owl", "pigeon"] = "pigeon"

    @field_validator("birth_date")
    @classmethod
    def valid_birth_date(cls, value):
        if value > date.today():
            raise ValueError("Дата рождения не может быть в будущем")
        return value

    @field_validator("email")
    @classmethod
    def valid_email(cls, value):
        validate_email(value, check_deliverability=False)
        return value


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    birth_date: date
    chronotype: str

    model_config = {"from_attributes": True}


class UserLogin(BaseModel):
    email: str
    password: str


# ---------- Задачи ----------


class TaskCreate(BaseModel):
    title: NonBlank
    description: str | None = None
    task_type: NonBlank = "routine"
    duration: Duration = 30
    due_date: date
    deadline_time: LocalTime | None = None
    start_time: LocalTime | None = None
    end_time: LocalTime | None = None
    priority: Priority = 1


class TaskUpdate(BaseModel):
    title: NonBlank | None = None
    description: str | None = None
    task_type: NonBlank | None = None
    duration: Duration | None = None
    due_date: date | None = None
    deadline_time: LocalTime | None = None
    start_time: LocalTime | None = None
    end_time: LocalTime | None = None
    is_completed: bool | None = None
    priority: Priority | None = None

    @model_validator(mode="after")
    def required_fields(self):
        for key in self.model_fields_set & {"title", "task_type", "duration", "due_date", "priority", "is_completed"}:
            if getattr(self, key) is None:
                raise ValueError(f"{key} не может быть null")
        return self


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
