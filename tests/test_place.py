from unittest.mock import patch

import httpx
import pytest

from fastapi import HTTPException

from backend.models import Place
from backend.services import place as place_service
from backend.services import place_details


def make_place_data():
    return {
        "name": "오사카성",
        "address": "Osaka, Japan",
        "latitude": 34.6873,
        "longitude": 135.5262,
        "category": "castle",
        "external_place_id": "test-osaka-castle",
    }


def make_google_response():
    return {
        "places": [
            {
                "id": "test-osaka-castle",
                "displayName": {
                    "text": "오사카성",
                    "languageCode": "ko",
                },
                "formattedAddress": "Osaka, Japan",
                "location": {
                    "latitude": 34.6873,
                    "longitude": 135.5262,
                },
                "primaryType": "castle",
            }
        ]
    }


# ==========================================
# Place 생성 및 저장 정책
# ==========================================


def test_create_place(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    response = client.post(
        "/places",
        headers=auth_headers,
        json=make_place_data(),
    )

    assert response.status_code == 201

    data = response.json()

    assert data["id"] is not None
    assert data["source"] == "google"
    assert data["name"] == "Google 장소"

    assert (
        data["external_place_id"]
        == "test-osaka-castle"
    )

    assert data["address"] is None
    assert data["latitude"] is None
    assert data["longitude"] is None
    assert data["category"] is None

    mock_google_place_details.assert_called_once_with(
        "test-osaka-castle"
    )

    # 실제 테스트 DB 저장 상태 검증
    stored_place = db.get(Place, data["id"])

    assert stored_place is not None
    assert stored_place.source == "google"
    assert stored_place.name == "Google 장소"

    assert stored_place.address is None
    assert stored_place.latitude is None
    assert stored_place.longitude is None
    assert stored_place.category is None


def test_create_duplicate_place_returns_existing_place(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    place_data = make_place_data()

    first_response = client.post(
        "/places",
        headers=auth_headers,
        json=place_data,
    )

    second_response = client.post(
        "/places",
        headers=auth_headers,
        json=place_data,
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201

    assert (
        first_response.json()["id"]
        == second_response.json()["id"]
    )

    assert db.query(Place).count() == 1

    # 이미 저장된 Place ID는 재사용한다.
    assert mock_google_place_details.call_count == 1


def test_create_place_requires_auth(client):
    response = client.post(
        "/places",
        json=make_place_data(),
    )

    assert response.status_code == 401


def test_create_place_without_external_id(
    client,
    auth_headers,
):
    data = make_place_data()
    data["external_place_id"] = None

    response = client.post(
        "/places",
        headers=auth_headers,
        json=data,
    )

    assert response.status_code == 400


def test_create_place_with_invalid_google_id(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    mock_google_place_details.side_effect = HTTPException(
        status_code=404,
        detail="Google place not found",
    )

    response = client.post(
        "/places",
        headers=auth_headers,
        json=make_place_data(),
    )

    assert response.status_code == 404

    # 존재하지 않는 Google 장소는 저장하지 않는다.
    assert db.query(Place).count() == 0


# ==========================================
# 입력값 검증
# ==========================================


def test_create_place_with_blank_name(
    client,
    auth_headers,
):
    data = make_place_data()
    data["name"] = "   "

    response = client.post(
        "/places",
        headers=auth_headers,
        json=data,
    )

    assert response.status_code == 422


def test_create_place_with_invalid_latitude(
    client,
    auth_headers,
):
    data = make_place_data()
    data["latitude"] = 91

    response = client.post(
        "/places",
        headers=auth_headers,
        json=data,
    )

    assert response.status_code == 422


def test_create_place_with_invalid_longitude(
    client,
    auth_headers,
):
    data = make_place_data()
    data["longitude"] = 181

    response = client.post(
        "/places",
        headers=auth_headers,
        json=data,
    )

    assert response.status_code == 422


def test_create_place_with_blank_external_id(
    client,
    auth_headers,
):
    data = make_place_data()
    data["external_place_id"] = "   "

    response = client.post(
        "/places",
        headers=auth_headers,
        json=data,
    )

    assert response.status_code == 422


# ==========================================
# Google Places 검색
# ==========================================


@patch("backend.services.place.httpx.post")
def test_search_places(
    mock_post,
    client,
    auth_headers,
):
    mock_post.return_value.status_code = 200

    mock_post.return_value.json.return_value = (
        make_google_response()
    )

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={"query": "오사카성"},
        )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["name"] == "오사카성"
    assert data[0]["address"] == "Osaka, Japan"
    assert data[0]["category"] == "castle"

    assert (
        data[0]["external_place_id"]
        == "test-osaka-castle"
    )

    assert data[0]["latitude"] == 34.6873
    assert data[0]["longitude"] == 135.5262


def test_search_places_requires_auth(client):
    response = client.get(
        "/places/search",
        params={"query": "오사카성"},
    )

    assert response.status_code == 401


@patch("backend.services.place.httpx.post")
def test_search_places_empty_result(
    mock_post,
    client,
    auth_headers,
):
    mock_post.return_value.status_code = 200

    mock_post.return_value.json.return_value = {
        "places": []
    }

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={"query": "없는장소"},
        )

    assert response.status_code == 200
    assert response.json() == []


@patch("backend.services.place.httpx.post")
def test_search_places_with_location_bias(
    mock_post,
    client,
    auth_headers,
):
    mock_post.return_value.status_code = 200

    mock_post.return_value.json.return_value = {
        "places": []
    }

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={
                "query": "스타벅스",
                "latitude": 34.6937,
                "longitude": 135.5023,
            },
        )

    assert response.status_code == 200

    body = mock_post.call_args.kwargs["json"]

    assert body["textQuery"] == "스타벅스"
    assert body["languageCode"] == "ko"
    assert body["pageSize"] == 5

    circle = body["locationBias"]["circle"]

    assert circle["center"]["latitude"] == 34.6937
    assert circle["center"]["longitude"] == 135.5023
    assert circle["radius"] == 10000.0


@patch("backend.services.place.httpx.post")
def test_search_places_without_location_bias(
    mock_post,
    client,
    auth_headers,
):
    mock_post.return_value.status_code = 200

    mock_post.return_value.json.return_value = {
        "places": []
    }

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={"query": "스타벅스"},
        )

    assert response.status_code == 200

    body = mock_post.call_args.kwargs["json"]

    assert "locationBias" not in body


def test_search_places_with_only_latitude(
    client,
    auth_headers,
):
    response = client.get(
        "/places/search",
        headers=auth_headers,
        params={
            "query": "스타벅스",
            "latitude": 34.6937,
        },
    )

    assert response.status_code == 400


# ==========================================
# Google Places API 오류 및 재시도
# ==========================================


@pytest.mark.parametrize(
    "google_status, expected_status, expected_calls",
    [
        (400, 502, 1),
        (403, 502, 1),
        (429, 503, 3),
        (500, 503, 3),
        (503, 503, 3),
    ],
)
@patch("backend.services.place.time.sleep")
@patch("backend.services.place.httpx.post")
def test_google_places_http_errors(
    mock_post,
    mock_sleep,
    google_status,
    expected_status,
    expected_calls,
):
    request = httpx.Request(
        "POST",
        place_service.GOOGLE_PLACES_SEARCH_URL,
    )

    mock_post.return_value = httpx.Response(
        status_code=google_status,
        request=request,
    )

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        with pytest.raises(HTTPException) as exc_info:
            place_service.search_places_service(
                query="스타벅스",
            )

    assert exc_info.value.status_code == expected_status
    assert mock_post.call_count == expected_calls

    if expected_calls == 3:
        assert mock_sleep.call_count == 2
    else:
        mock_sleep.assert_not_called()


@patch("backend.services.place.time.sleep")
@patch("backend.services.place.httpx.post")
def test_google_places_timeout(
    mock_post,
    mock_sleep,
):
    mock_post.side_effect = httpx.ReadTimeout(
        "Google Places API timed out"
    )

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        with pytest.raises(HTTPException) as exc_info:
            place_service.search_places_service(
                query="스타벅스",
            )

    assert exc_info.value.status_code == 504
    assert mock_post.call_count == 3
    assert mock_sleep.call_count == 2


@patch("backend.services.place.httpx.post")
def test_google_places_connection_error(mock_post):
    mock_post.side_effect = httpx.ConnectError(
        "Connection failed"
    )

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        with pytest.raises(HTTPException) as exc_info:
            place_service.search_places_service(
                query="스타벅스",
            )

    assert exc_info.value.status_code == 502
    assert mock_post.call_count == 1


@patch("backend.services.place.time.sleep")
@patch("backend.services.place.httpx.post")
def test_google_places_retry_then_success(
    mock_post,
    mock_sleep,
):
    request = httpx.Request(
        "POST",
        place_service.GOOGLE_PLACES_SEARCH_URL,
    )

    mock_post.side_effect = [
        httpx.Response(
            status_code=503,
            request=request,
        ),
        httpx.Response(
            status_code=200,
            request=request,
            json={"places": []},
        ),
    ]

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        result = place_service.search_places_service(
            query="스타벅스",
        )

    assert result == []
    assert mock_post.call_count == 2

    mock_sleep.assert_called_once_with(0.2)


# ==========================================
# Day45 실시간 조회 및 캐싱 제거
# ==========================================


@patch("backend.services.place.request_google_places")
def test_place_search_always_requests_google(
    mock_google,
):
    mock_google.return_value = make_google_response()

    first_result = place_service.search_places_service(
        "오사카성"
    )

    second_result = place_service.search_places_service(
        "오사카성"
    )

    assert first_result == second_result
    assert mock_google.call_count == 2


@patch("backend.services.place.request_google_places")
def test_place_search_normalizes_query(mock_google):
    mock_google.return_value = make_google_response()

    result = place_service.search_places_service(
        "  오사카성  "
    )

    assert len(result) == 1

    body = mock_google.call_args.kwargs["body"]

    assert body["textQuery"] == "오사카성"


@patch("backend.services.place.request_google_places")
def test_place_search_blank_query(mock_google):
    result = place_service.search_places_service(
        "   "
    )

    assert result == []

    mock_google.assert_not_called()


@patch("backend.services.place.request_google_places")
def test_place_search_empty_result_is_not_cached(
    mock_google,
):
    mock_google.return_value = {"places": []}

    first_result = place_service.search_places_service(
        "없는장소"
    )

    second_result = place_service.search_places_service(
        "없는장소"
    )

    assert first_result == []
    assert second_result == []

    assert mock_google.call_count == 2


@patch("backend.services.place.request_google_places")
def test_place_search_changes_location_bias(
    mock_google,
):
    mock_google.return_value = {"places": []}

    place_service.search_places_service(
        query="스타벅스",
        latitude=34.6937,
        longitude=135.5023,
    )

    place_service.search_places_service(
        query="스타벅스",
        latitude=37.5665,
        longitude=126.9780,
    )

    first_body = (
        mock_google.call_args_list[0].kwargs["body"]
    )

    second_body = (
        mock_google.call_args_list[1].kwargs["body"]
    )

    first_center = (
        first_body["locationBias"]["circle"]["center"]
    )

    second_center = (
        second_body["locationBias"]["circle"]["center"]
    )

    assert first_center != second_center
    assert mock_google.call_count == 2


@patch("backend.services.place.request_google_places")
def test_place_search_does_not_save_to_database(
    mock_google,
    db,
):
    mock_google.return_value = make_google_response()

    result = place_service.search_places_service(
        "오사카성"
    )

    assert len(result) == 1

    assert db.query(Place).count() == 0


@patch("backend.services.place.request_google_places")
def test_place_search_skips_missing_external_id(
    mock_google,
):
    mock_google.return_value = {
        "places": [
            {
                "displayName": {
                    "text": "Invalid place",
                },
            }
        ]
    }

    result = place_service.search_places_service(
        "장소"
    )

    assert result == []


# ==========================================
# Day45 Place Details API
# ==========================================


def test_place_details_requires_auth(client):
    response = client.get(
        "/places/details",
        params={
            "external_place_id": "test-osaka-castle",
        },
    )

    assert response.status_code == 401


@patch("backend.services.place_details.httpx.get")
def test_get_place_details(
    mock_get,
    client,
    auth_headers,
):
    mock_get.return_value.status_code = 200

    mock_get.return_value.json.return_value = {
        "id": "test-osaka-castle",
        "displayName": {
            "text": "오사카성",
        },
        "formattedAddress": "Osaka, Japan",
        "location": {
            "latitude": 34.6873,
            "longitude": 135.5262,
        },
        "primaryType": "castle",
    }

    with patch.object(
        place_details,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/details",
            headers=auth_headers,
            params={
                "external_place_id": "test-osaka-castle",
            },
        )

    assert response.status_code == 200

    data = response.json()

    assert data["name"] == "오사카성"
    assert data["address"] == "Osaka, Japan"
    assert data["latitude"] == 34.6873
    assert data["longitude"] == 135.5262

    assert (
        data["external_place_id"]
        == "test-osaka-castle"
    )

    mock_get.assert_called_once()


@patch("backend.services.place_details.httpx.get")
def test_get_place_details_not_found(
    mock_get,
    client,
    auth_headers,
):
    request = httpx.Request(
        "GET",
        "https://places.googleapis.com/v1/places/invalid",
    )

    mock_get.return_value = httpx.Response(
        status_code=404,
        request=request,
    )

    with patch.object(
        place_details,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/details",
            headers=auth_headers,
            params={
                "external_place_id": "invalid",
            },
        )

    assert response.status_code == 404

    mock_get.assert_called_once()


@patch("backend.services.place_details.time.sleep")
@patch("backend.services.place_details.httpx.get")
def test_get_place_details_timeout(
    mock_get,
    mock_sleep,
    client,
    auth_headers,
):
    mock_get.side_effect = httpx.ReadTimeout(
        "Google Place Details timeout"
    )

    with patch.object(
        place_details,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        response = client.get(
            "/places/details",
            headers=auth_headers,
            params={
                "external_place_id": "test-osaka-castle",
            },
        )

    assert response.status_code == 504
    assert mock_get.call_count == 3
    assert mock_sleep.call_count == 2