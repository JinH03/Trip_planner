from unittest.mock import MagicMock, patch

import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
from backend.main import app
from backend.models import User
from backend.services.auth import create_access_token


TEST_DATABASE_URL = "sqlite://"


engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={
        "check_same_thread": False,
    },
    poolclass=StaticPool,
)


TestingSessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


def override_get_db():
    """
    실제 PostgreSQL 대신
    테스트용 SQLite Session을 반환한다.
    """

    db = TestingSessionLocal()

    try:
        yield db

    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def reset_database():
    """
    각 테스트가 독립적인 DB 상태에서
    실행되도록 초기화한다.
    """

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    yield

    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    """
    FastAPI 테스트 클라이언트.
    """

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db():
    """
    테스트용 SQLAlchemy Session.
    """

    database = TestingSessionLocal()

    try:
        yield database

    finally:
        database.close()


def create_test_user(
    db,
    email: str,
) -> User:
    """
    이메일 인증이 완료된 테스트 사용자를 생성한다.
    """

    user = User(
        email=email,
        password_hash=None,
        email_verified=True,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def create_auth_headers(
    db,
    email: str,
) -> dict:
    """
    테스트 사용자 JWT 인증 헤더를 생성한다.
    """

    user = create_test_user(
        db=db,
        email=email,
    )

    access_token = create_access_token(
        user.id
    )

    return {
        "Authorization": f"Bearer {access_token}"
    }


@pytest.fixture
def auth_headers(db):
    return create_auth_headers(
        db=db,
        email="test@example.com",
    )


@pytest.fixture
def second_auth_headers(db):
    return create_auth_headers(
        db=db,
        email="second@example.com",
    )


@pytest.fixture(autouse=True)
def mock_redis_for_unit_tests(request):
    """
    일반 테스트에서는 Redis Rate Limiting을
    Mock으로 대체한다.

    실제 Redis 통합 테스트는 Mock에서 제외한다.

    Day45:
    장소 검색 캐싱 제거에 따라
    장소 캐시 관련 Mock도 제거한다.
    """

    integration_tests = {
        "test_redis_integration.py",
        "test_rate_limit_integration.py",
    }

    if request.node.path.name in integration_tests:
        yield
        return

    rate_limit_client = MagicMock()

    # 요청 횟수 1회, 남은 TTL 60초
    rate_limit_client.eval.return_value = [1, 60]

    with patch(
        "backend.dependencies.rate_limit.get_redis_client",
        return_value=rate_limit_client,
    ):
        yield


@pytest.fixture
def mock_google_place_details():
    from backend.schemas.place import GooglePlaceDetails

    def fake_details(external_place_id: str):
        return GooglePlaceDetails(
            name="오사카성",
            address="Osaka, Japan",
            latitude=34.6873,
            longitude=135.5262,
            category="castle",
            external_place_id=external_place_id,
        )

    with patch(
        "backend.services.place.get_google_place_details",
        side_effect=fake_details,
    ) as mock_details:
        yield mock_details