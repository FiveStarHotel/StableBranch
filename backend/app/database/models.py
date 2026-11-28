from docs.conf import project
from typing import Any
from datetime import datetime

from sqlalchemy import ForeignKey, String, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.database.base import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(256), unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    hash_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(default=False)
    verification_code_hash: Mapped[str | None] = mapped_column(String(64), default=None)
    verification_code_expires_at: Mapped[datetime | None] = mapped_column(default=None)
    verification_attempts: Mapped[int] = mapped_column(default=0)


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    hash_token: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None] = mapped_column(default=None)


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(128), nullable=False)
    description: Mapped[str] = mapped_column(Text(5000), default=None)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))


class Event(Base):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(128), nullable=True)
    content_text: Mapped[str] = mapped_column(Text(10_000), default=None)
    previous_event_id: Mapped[int] = mapped_column(ForeignKey("events.id"))
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))


class Entity(Base):
    __tablename__ = "entities"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    initial_description: Mapped[str] = mapped_column(Text(7000), default=None)
    initial_traits: Mapped[dict[str, Any]] = mapped_column(JSON, default=None)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))


class EntityEvent(Base):
    __tablename__ = "entities_events"

    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"), primary_key=True)
    entity_content_text: Mapped[str] = mapped_column(Text(7000), nullable=False)
    entity_traits: Mapped[dict[str, Any]] = mapped_column(JSON, default=None)