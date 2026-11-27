"""Request bodies. Everything the admin panel or the public site sends is validated here."""
import re
from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, field_validator


class Model(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="ignore")


def _safe_url(value: str) -> str:
    """Stored links may only point to our uploads folder or an https page."""
    if value == "" or value.startswith("/uploads/") or value.startswith("https://"):
        return value
    raise ValueError("a link must start with /uploads/ or https://")


def _iso_date(value: str) -> str:
    if value == "":
        return value
    try:
        date.fromisoformat(value)
    except ValueError:
        raise ValueError("a date must be written as YYYY-MM-DD")
    return value


Url = Annotated[str, Field(max_length=500), AfterValidator(_safe_url)]
IsoDate = Annotated[str, AfterValidator(_iso_date)]
Short = Annotated[str, Field(max_length=200)]
Text = Annotated[str, Field(max_length=6000)]

# ------------------------------------------------------------------ auth


class Login(Model):
    username: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=1, max_length=72)


class ChangePassword(Model):
    current_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=8, max_length=72)


# --------------------------------------------------------------- settings


class Phone(Model):
    label: Short = ""
    label_en: Short = ""
    number: str = Field(min_length=3, max_length=30)


class Fact(Model):
    label_hi: Short
    label_en: Short = ""
    value: Short
    value_en: Short = ""


class Settings(Model):
    name_hi: str = Field(min_length=2, max_length=200)
    name_en: Short = ""
    place_hi: Short = ""
    place_en: Short = ""
    motto: Short = ""
    motto_en: Short = ""
    motto_meaning_hi: Short = ""
    motto_meaning_en: Short = ""
    established: str = Field(default="", max_length=10)
    address_hi: Text = ""
    address_en: Text = ""
    pin: str = Field(default="", max_length=10)
    phones: list[Phone] = Field(default_factory=list, max_length=6)
    email: Short = ""
    office_hours_hi: Short = ""
    office_hours_en: Short = ""
    about_hi: Text = ""
    about_en: Text = ""
    principal_name: Short = ""
    principal_name_en: Short = ""
    principal_title: Short = ""
    principal_title_en: Short = ""
    principal_message_hi: Text = ""
    principal_message_en: Text = ""
    principal_photo: Url = ""
    facts: list[Fact] = Field(default_factory=list, max_length=12)
    demo_mode: bool = False
    demo_hint: Short = ""
    demo_hint_en: Short = ""
    credit_name: Short = ""
    credit_url: Url = ""


# ---------------------------------------------------------------- content


class Slide(Model):
    image: Url = Field(min_length=1)
    caption: Short = ""
    caption_en: Short = ""
    active: bool = True
    order: int = 0


class Notice(Model):
    title: str = Field(min_length=2, max_length=300)
    title_en: str = Field(default="", max_length=300)
    body: Text = ""
    body_en: Text = ""
    category: Short = "सामान्य"
    date: IsoDate = Field(min_length=10)
    attachment: Url = ""
    pinned: bool = False
    published: bool = True


class Teacher(Model):
    name: str = Field(min_length=2, max_length=120)
    name_en: Short = ""
    designation: Short = ""
    designation_en: Short = ""
    qualification: Short = ""
    qualification_en: Short = ""
    subjects: Short = ""
    subjects_en: Short = ""
    since_year: int | None = Field(default=None, ge=1950, le=2100)
    photo: Url = ""
    order: int = 0
    active: bool = True


class Facility(Model):
    title: str = Field(min_length=2, max_length=120)
    title_en: Short = ""
    description: Text = ""
    description_en: Text = ""
    image: Url = ""
    order: int = 0


class Topper(Model):
    name: str = Field(min_length=2, max_length=120)
    name_en: Short = ""
    year: str = Field(min_length=2, max_length=20)
    class_name: Short = ""
    exam: Short = ""
    exam_en: Short = ""
    rank: int = Field(default=1, ge=1, le=100)
    score: Short = ""
    photo: Url = ""


class Photo(Model):
    url: Url = Field(min_length=1)
    caption: Short = ""
    caption_en: Short = ""


class Album(Model):
    title: str = Field(min_length=2, max_length=200)
    title_en: Short = ""
    date: IsoDate = Field(min_length=10)
    description: Text = ""
    description_en: Text = ""
    cover: Url = ""
    photos: list[Photo] = Field(default_factory=list, max_length=200)


# ------------------------------------------------------------------ forms

FieldType = Literal["text", "textarea", "number", "date", "phone", "email", "select", "radio", "checkbox"]


class FormField(Model):
    key: str = Field(default="", max_length=40)
    label: str = Field(min_length=1, max_length=200)
    label_en: Short = ""
    type: FieldType = "text"
    required: bool = False
    options: list[Short] = Field(default_factory=list, max_length=30)
    options_en: list[Short] = Field(default_factory=list, max_length=30)  # same order as options

    @field_validator("key")
    @classmethod
    def _key(cls, v: str) -> str:
        if v and not re.fullmatch(r"[a-z0-9_]{1,40}", v):
            raise ValueError("invalid key")
        return v


class FormDef(Model):
    title: str = Field(min_length=2, max_length=200)
    title_en: Short = ""
    description: Text = ""
    description_en: Text = ""
    last_date: IsoDate = ""
    is_open: bool = True
    fields: list[FormField] = Field(min_length=1, max_length=40)


class Submission(Model):
    data: dict[str, object]
    website: str = ""  # honeypot: real visitors never see or fill this


# ---------------------------------------------------------------- results


class Exam(Model):
    name: str = Field(min_length=2, max_length=200)
    name_en: Short = ""
    class_name: str = Field(min_length=1, max_length=40)
    session: str = Field(min_length=2, max_length=20)
    published: bool = False
    show_rank: bool = False
    pass_percent: float = Field(default=33, ge=0, le=100)


class Mark(Model):
    subject: str = Field(min_length=1, max_length=80)
    max: float = Field(default=100, gt=0, le=1000)
    obtained: float | None = Field(default=None, ge=0, le=1000)
    absent: bool = False


class ResultIn(Model):
    roll_no: str = Field(min_length=1, max_length=30)
    admission_no: str = Field(default="", max_length=30)
    name: str = Field(min_length=2, max_length=120)
    name_en: Short = ""
    father_name: Short = ""
    father_name_en: Short = ""
    dob: IsoDate = Field(min_length=10)
    section: str = Field(default="", max_length=20)
    marks: list[Mark] = Field(min_length=1, max_length=20)


class Lookup(Model):
    exam_id: str = Field(max_length=40)
    id_type: Literal["roll_no", "admission_no"] = "roll_no"
    id_value: str = Field(min_length=1, max_length=30)
    dob: IsoDate = Field(min_length=10)
    captcha_token: str = Field(max_length=200)
    captcha_answer: str = Field(max_length=12)
