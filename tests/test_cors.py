import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.cors import configure_cors


ALLOWED_ORIGIN = "http://localhost:3000"
BLOCKED_ORIGIN = "https://unknown.example.com"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv(
        "CORS_ALLOWED_ORIGINS",
        ALLOWED_ORIGIN,
    )

    app = FastAPI()

    @app.get("/health")
    def health():
        return {"status": "ok"}

    configure_cors(app)

    with TestClient(app) as test_client:
        yield test_client


def test_allowed_origin(client):
    response = client.get(
        "/health",
        headers={"Origin": ALLOWED_ORIGIN},
    )

    assert response.status_code == 200
    assert (
        response.headers["access-control-allow-origin"]
        == ALLOWED_ORIGIN
    )


def test_disallowed_origin(client):
    response = client.get(
        "/health",
        headers={"Origin": BLOCKED_ORIGIN},
    )

    assert response.status_code == 200
    assert (
        "access-control-allow-origin"
        not in response.headers
    )


def test_allowed_preflight(client):
    response = client.options(
        "/health",
        headers={
            "Origin": ALLOWED_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": (
                "authorization,content-type"
            ),
        },
    )

    assert response.status_code == 200
    assert (
        response.headers["access-control-allow-origin"]
        == ALLOWED_ORIGIN
    )


def test_disallowed_preflight(client):
    response = client.options(
        "/health",
        headers={
            "Origin": BLOCKED_ORIGIN,
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 400


def test_disallowed_method(client):
    response = client.options(
        "/health",
        headers={
            "Origin": ALLOWED_ORIGIN,
            "Access-Control-Request-Method": "TRACE",
        },
    )

    assert response.status_code == 400


def test_disallowed_header(client):
    response = client.options(
        "/health",
        headers={
            "Origin": ALLOWED_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "X-Unknown",
        },
    )

    assert response.status_code == 400


def test_request_without_origin(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert (
        "access-control-allow-origin"
        not in response.headers
    )


def test_wildcard_origin_rejected(monkeypatch):
    monkeypatch.setenv("CORS_ALLOWED_ORIGINS", "*")

    with pytest.raises(ValueError):
        configure_cors(FastAPI())


def test_credentials_not_enabled(client):
    response = client.get(
        "/health",
        headers={"Origin": ALLOWED_ORIGIN},
    )

    assert (
        "access-control-allow-credentials"
        not in response.headers
    )


def test_exposed_request_id(client):
    response = client.get(
        "/health",
        headers={"Origin": ALLOWED_ORIGIN},
    )

    assert (
        "x-request-id"
        in response.headers[
            "access-control-expose-headers"
        ].lower()
    )