import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from app.cache import invalidate_read_cache
from app.database import Base, get_db
from app.dependencies import invalidate_user_cache
from app.main import app
from app.models import User, UserRole
from app.security import create_access_token, hash_password


@pytest.fixture()
def db_session():
    """Provide a fresh SQLite test database session per test."""
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    url = f"sqlite:///{path}"
    engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _enable_fk(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()
        if os.path.exists(path):
            os.remove(path)


@pytest.fixture()
def client(db_session):
    """FastAPI TestClient wired to the isolated test DB session."""

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    invalidate_user_cache()
    invalidate_read_cache()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    invalidate_user_cache()
    invalidate_read_cache()


def create_user_in_db(
    db_session,
    *,
    name: str,
    email: str,
    password: str = "Password123!",
    role: UserRole = UserRole.DEVELOPER,
    is_active: bool = True,
) -> User:
    user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=role,
        is_active=is_active,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def auth_headers(user: User) -> dict[str, str]:
    token = create_access_token(subject=user.id, role=user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def seeded_users(db_session):
    admin = create_user_in_db(
        db_session, name="Admin User", email="admin@test.com", role=UserRole.ADMIN
    )
    pm1 = create_user_in_db(
        db_session, name="PM One", email="pm1@test.com", role=UserRole.PROJECT_MANAGER
    )
    pm2 = create_user_in_db(
        db_session, name="PM Two", email="pm2@test.com", role=UserRole.PROJECT_MANAGER
    )
    dev1 = create_user_in_db(
        db_session, name="Dev One", email="dev1@test.com", role=UserRole.DEVELOPER
    )
    dev2 = create_user_in_db(
        db_session, name="Dev Two", email="dev2@test.com", role=UserRole.DEVELOPER
    )
    return {
        "admin": admin,
        "pm1": pm1,
        "pm2": pm2,
        "dev1": dev1,
        "dev2": dev2,
    }
