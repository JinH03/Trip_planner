from unittest.mock import patch

import httpx
import pytest

from backend.models import Trip
from backend.services import place as place_service


# ==========================================
# 공통 테스트 Helper
# ==========================================


def make_trip_data(**overrides):
    data = {
        "title": "오사카 여행",
        "destination": "오사카",
        "start_date": "2026-10-10",
        "end_date": "2026-10-12",
    }

    data.update(overrides)

    return data


def create_test_trip(
    client,
    auth_headers,
    **overrides,
):
    response = client.post(
        "/trips",
        headers=auth_headers,
        json=make_trip_data(**overrides),
    )

    assert response.status_code == 201

    return response.json()


def get_trip_detail(
    client,
    auth_headers,
    trip_id,
    sort_by="manual",
):
    response = client.get(
        f"/trips/{trip_id}/detail",
        headers=auth_headers,
        params={"sort_by": sort_by},
    )

    assert response.status_code == 200

    return response.json()


def assert_no_destination_coordinates(data):
    assert data["destination_latitude"] is None
    assert data["destination_longitude"] is None


def assert_no_stored_coordinates(db, trip_id):
    db.expire_all()

    trip = db.get(Trip, trip_id)

    assert trip is not None
    assert trip.destination_latitude is None
    assert trip.destination_longitude is None


# ==========================================
# 인증 및 여행 CRUD
# ==========================================


def test_get_trips_without_token(client):
    response = client.get("/trips")

    assert response.status_code == 401


def test_create_trip_without_token(client):
    response = client.post(
        "/trips",
        json=make_trip_data(),
    )

    assert response.status_code == 401


def test_create_trip(client, auth_headers):
    data = create_test_trip(
        client,
        auth_headers,
    )

    assert data["title"] == "오사카 여행"
    assert data["destination"] == "오사카"
    assert data["start_date"] == "2026-10-10"
    assert data["end_date"] == "2026-10-12"

    assert_no_destination_coordinates(data)


def test_get_trips(client, auth_headers):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    response = client.get(
        "/trips",
        headers=auth_headers,
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["id"] == trip["id"]


def test_get_trip(client, auth_headers):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    response = client.get(
        f"/trips/{trip['id']}",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == trip["id"]


def test_delete_trip(client, auth_headers):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    trip_id = trip["id"]

    response = client.delete(
        f"/trips/{trip_id}",
        headers=auth_headers,
    )

    assert response.status_code == 204

    response = client.get(
        f"/trips/{trip_id}",
        headers=auth_headers,
    )

    assert response.status_code == 404


# ==========================================
# 여행 날짜 자동 생성 및 변경
# ==========================================


def test_create_trip_creates_trip_days(
    client,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
        title="도쿄 여행",
        destination="도쿄",
    )

    detail = get_trip_detail(
        client,
        auth_headers,
        trip["id"],
    )

    days = detail["days"]

    assert len(days) == 3

    assert [day["day_number"] for day in days] == [
        1, 2, 3
    ]

    assert [day["date"] for day in days] == [
        "2026-10-10",
        "2026-10-11",
        "2026-10-12",
    ]


def test_create_single_day_trip(
    client,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
        end_date="2026-10-10",
    )

    detail = get_trip_detail(
        client,
        auth_headers,
        trip["id"],
    )

    assert len(detail["days"]) == 1
    assert detail["days"][0]["day_number"] == 1
    assert detail["days"][0]["date"] == "2026-10-10"


def test_update_trip_expands_trip_days(
    client,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
        title="부산 여행",
        destination="부산",
        end_date="2026-10-11",
    )

    trip_id = trip["id"]

    response = client.put(
        f"/trips/{trip_id}",
        headers=auth_headers,
        json=make_trip_data(
            title="부산 여행 수정",
            destination="부산",
            end_date="2026-10-13",
        ),
    )

    assert response.status_code == 200

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
    )

    days = detail["days"]

    assert len(days) == 4

    assert [day["day_number"] for day in days] == [
        1, 2, 3, 4
    ]

    assert [day["date"] for day in days] == [
        "2026-10-10",
        "2026-10-11",
        "2026-10-12",
        "2026-10-13",
    ]


def test_update_trip_shrinks_trip_days(
    client,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
        title="제주 여행",
        destination="제주",
        end_date="2026-10-13",
    )

    trip_id = trip["id"]

    response = client.put(
        f"/trips/{trip_id}",
        headers=auth_headers,
        json=make_trip_data(
            title="제주 여행",
            destination="제주",
            end_date="2026-10-11",
        ),
    )

    assert response.status_code == 200

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
    )

    days = detail["days"]

    assert len(days) == 2

    assert [day["day_number"] for day in days] == [
        1, 2
    ]

    assert [day["date"] for day in days] == [
        "2026-10-10",
        "2026-10-11",
    ]


# ==========================================
# 입력값 검증
# ==========================================


def test_create_trip_with_blank_title(
    client,
    auth_headers,
):
    response = client.post(
        "/trips",
        headers=auth_headers,
        json=make_trip_data(title="   "),
    )

    assert response.status_code == 422


def test_create_trip_with_blank_destination(
    client,
    auth_headers,
):
    response = client.post(
        "/trips",
        headers=auth_headers,
        json=make_trip_data(destination="   "),
    )

    assert response.status_code == 422


def test_create_trip_with_too_long_title(
    client,
    auth_headers,
):
    response = client.post(
        "/trips",
        headers=auth_headers,
        json=make_trip_data(title="가" * 201),
    )

    assert response.status_code == 422


def test_create_trip_with_invalid_date_range(
    client,
    auth_headers,
):
    response = client.post(
        "/trips",
        headers=auth_headers,
        json=make_trip_data(
            start_date="2026-10-12",
            end_date="2026-10-10",
        ),
    )

    assert response.status_code == 400


# ==========================================
# Day45 목적지 좌표 저장 정책
# ==========================================


@patch("backend.services.place.httpx.post")
def test_create_trip_does_not_store_destination_coordinates(
    mock_post,
    client,
    db,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    assert_no_destination_coordinates(trip)

    assert_no_stored_coordinates(
        db,
        trip["id"],
    )

    # 여행 생성 시 Google API를 호출하지 않는다.
    mock_post.assert_not_called()


@patch("backend.services.place.httpx.post")
def test_update_trip_does_not_store_destination_coordinates(
    mock_post,
    client,
    db,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    trip_id = trip["id"]

    response = client.put(
        f"/trips/{trip_id}",
        headers=auth_headers,
        json=make_trip_data(
            title="도쿄 여행",
            destination="도쿄",
        ),
    )

    assert response.status_code == 200

    data = response.json()

    assert data["destination"] == "도쿄"

    assert_no_destination_coordinates(data)

    assert_no_stored_coordinates(
        db,
        trip_id,
    )

    mock_post.assert_not_called()


@patch("backend.services.place.httpx.post")
def test_update_trip_with_unchanged_destination(
    mock_post,
    client,
    db,
    auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    trip_id = trip["id"]

    response = client.put(
        f"/trips/{trip_id}",
        headers=auth_headers,
        json=make_trip_data(
            title="오사카 여행 수정",
            end_date="2026-10-13",
        ),
    )

    assert response.status_code == 200

    data = response.json()

    assert data["destination"] == "오사카"
    assert data["title"] == "오사카 여행 수정"

    assert_no_destination_coordinates(data)

    assert_no_stored_coordinates(
        db,
        trip_id,
    )

    mock_post.assert_not_called()


@pytest.mark.parametrize(
    "destination",
    ["오사카", "도쿄"],
)
@patch("backend.services.place.httpx.post")
def test_update_trip_clears_legacy_coordinates(
    mock_post,
    client,
    db,
    auth_headers,
    destination,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    trip_id = trip["id"]

    # 이전 버전에서 저장한 좌표를
    # SQLite 테스트 DB에 재현한다.

    stored_trip = db.get(Trip, trip_id)

    stored_trip.destination_latitude = 34.6937
    stored_trip.destination_longitude = 135.5023

    db.commit()

    response = client.put(
        f"/trips/{trip_id}",
        headers=auth_headers,
        json=make_trip_data(
            destination=destination,
        ),
    )

    assert response.status_code == 200

    assert_no_destination_coordinates(
        response.json()
    )

    assert_no_stored_coordinates(
        db,
        trip_id,
    )

    mock_post.assert_not_called()


# ==========================================
# 외부 API 장애와 여행 CRUD 분리
# ==========================================


@patch("backend.services.place.httpx.post")
def test_create_trip_when_google_api_fails(
    mock_post,
    client,
    auth_headers,
):
    mock_post.side_effect = httpx.ConnectError(
        "Google Places API unavailable"
    )

    trip = create_test_trip(
        client,
        auth_headers,
    )

    assert_no_destination_coordinates(trip)

    # Google API가 장애 상태여도
    # 여행 생성은 외부 API에 의존하지 않는다.

    mock_post.assert_not_called()


@patch("backend.services.place.httpx.post")
def test_update_trip_when_google_api_fails(
    mock_post,
    client,
    auth_headers,
):
    mock_post.side_effect = httpx.ConnectError(
        "Google Places API unavailable"
    )

    trip = create_test_trip(
        client,
        auth_headers,
    )

    trip_id = trip["id"]

    response = client.put(
        f"/trips/{trip_id}",
        headers=auth_headers,
        json=make_trip_data(
            title="일본 여행 수정",
            destination="도쿄",
        ),
    )

    assert response.status_code == 200

    data = response.json()

    assert data["destination"] == "도쿄"

    assert_no_destination_coordinates(data)

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
    )

    assert detail["destination"] == "도쿄"

    mock_post.assert_not_called()


# ==========================================
# 실시간 목적지 좌표 조회
# ==========================================


def make_destination_response():
    return {
        "places": [
            {
                "location": {
                    "latitude": 34.6937,
                    "longitude": 135.5023,
                }
            }
        ]
    }


def make_search_response():
    return {
        "places": [
            {
                "id": "test-starbucks-osaka",
                "formattedAddress": "Osaka, Japan",
                "location": {
                    "latitude": 34.7000,
                    "longitude": 135.5000,
                },
                "displayName": {
                    "text": "스타벅스 오사카",
                    "languageCode": "ko",
                },
                "primaryType": "coffee_shop",
            }
        ]
    }


def make_http_response(data, status_code=200):
    request = httpx.Request(
        "POST",
        "https://places.googleapis.com/v1/places:searchText",
    )

    return httpx.Response(
        status_code=status_code,
        request=request,
        json=data,
    )


@patch("backend.services.place.httpx.post")
def test_search_places_with_trip_id_resolves_live_coordinates(
    mock_post,
    client,
    db,
    auth_headers,
):
    mock_post.side_effect = [
        make_http_response(
            make_destination_response()
        ),
        make_http_response(
            make_search_response()
        ),
    ]

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        trip = create_test_trip(
            client,
            auth_headers,
        )

        # 여행 생성 시에는 외부 API 호출이 없다.
        mock_post.assert_not_called()

        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={
                "query": "스타벅스",
                "trip_id": trip["id"],
            },
        )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["name"] == "스타벅스 오사카"

    assert mock_post.call_count == 2

    # 첫 번째 호출:
    # 장소 검색 시점에 목적지 좌표 조회

    first_body = (
        mock_post.call_args_list[0].kwargs["json"]
    )

    assert first_body["textQuery"] == "오사카"
    assert first_body["pageSize"] == 1

    # 두 번째 호출:
    # 목적지 좌표 기반 장소 검색

    second_body = (
        mock_post.call_args_list[1].kwargs["json"]
    )

    assert second_body["textQuery"] == "스타벅스"

    center = second_body[
        "locationBias"
    ]["circle"]["center"]

    assert center["latitude"] == 34.6937
    assert center["longitude"] == 135.5023

    # 검색에 사용한 좌표는 DB에 저장하지 않는다.

    assert_no_stored_coordinates(
        db,
        trip["id"],
    )


@patch("backend.services.place.httpx.post")
def test_search_places_with_explicit_coordinates(
    mock_post,
    client,
    db,
    auth_headers,
):
    mock_post.return_value = make_http_response(
        make_search_response()
    )

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        trip = create_test_trip(
            client,
            auth_headers,
        )

        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={
                "query": "스타벅스",
                "trip_id": trip["id"],
                "latitude": 34.7000,
                "longitude": 135.5000,
            },
        )

    assert response.status_code == 200

    # 좌표를 직접 전달했으므로
    # 별도의 목적지 좌표 조회가 필요하지 않다.

    assert mock_post.call_count == 1

    body = mock_post.call_args.kwargs["json"]

    center = body[
        "locationBias"
    ]["circle"]["center"]

    assert center["latitude"] == 34.7000
    assert center["longitude"] == 135.5000

    assert_no_stored_coordinates(
        db,
        trip["id"],
    )


@patch("backend.services.place.httpx.post")
def test_search_places_when_destination_has_no_coordinates(
    mock_post,
    client,
    auth_headers,
):
    mock_post.side_effect = [
        make_http_response({"places": []}),
        make_http_response(
            make_search_response()
        ),
    ]

    with patch.object(
        place_service,
        "GOOGLE_PLACES_API_KEY",
        "test-api-key",
    ):
        trip = create_test_trip(
            client,
            auth_headers,
        )

        response = client.get(
            "/places/search",
            headers=auth_headers,
            params={
                "query": "스타벅스",
                "trip_id": trip["id"],
            },
        )

    assert response.status_code == 200

    assert len(response.json()) == 1
    assert mock_post.call_count == 2

    search_body = (
        mock_post.call_args_list[1].kwargs["json"]
    )

    assert "locationBias" not in search_body


# ==========================================
# 사용자 데이터 격리
# ==========================================


def test_trip_user_isolation(
    client,
    auth_headers,
    second_auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    trip_id = trip["id"]

    response = client.get(
        "/trips",
        headers=second_auth_headers,
    )

    assert response.status_code == 200
    assert response.json() == []

    response = client.get(
        f"/trips/{trip_id}",
        headers=second_auth_headers,
    )

    assert response.status_code == 404


def test_other_user_cannot_update_trip(
    client,
    auth_headers,
    second_auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    response = client.put(
        f"/trips/{trip['id']}",
        headers=second_auth_headers,
        json=make_trip_data(
            title="다른 사용자 수정 요청",
        ),
    )

    assert response.status_code == 404


def test_other_user_cannot_delete_trip(
    client,
    auth_headers,
    second_auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    response = client.delete(
        f"/trips/{trip['id']}",
        headers=second_auth_headers,
    )

    assert response.status_code == 404

    response = client.get(
        f"/trips/{trip['id']}",
        headers=auth_headers,
    )

    assert response.status_code == 200


@patch("backend.services.place.httpx.post")
def test_search_places_with_other_user_trip_forbidden(
    mock_post,
    client,
    auth_headers,
    second_auth_headers,
):
    trip = create_test_trip(
        client,
        auth_headers,
    )

    response = client.get(
        "/places/search",
        headers=second_auth_headers,
        params={
            "query": "스타벅스",
            "trip_id": trip["id"],
        },
    )

    assert response.status_code == 404

    mock_post.assert_not_called()


# ==========================================
# 여행 상세 일정 정렬
# ==========================================


def create_day17_trip(client, auth_headers):
    trip = create_test_trip(
        client,
        auth_headers,
        start_date="2026-11-01",
        end_date="2026-11-02",
    )

    trip_id = trip["id"]

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
    )

    day_ids = [
        day["id"]
        for day in detail["days"]
    ]

    return trip_id, day_ids


def create_day17_schedule(
    client,
    auth_headers,
    day_id,
    title,
    start_time,
    end_time,
    order_index,
):
    response = client.post(
        f"/trip-days/{day_id}/schedules",
        headers=auth_headers,
        json={
            "title": title,
            "start_time": start_time,
            "end_time": end_time,
            "order_index": order_index,
        },
    )

    assert response.status_code == 201

    return response.json()


def test_trip_detail_sort_manual_and_time(
    client,
    auth_headers,
):
    trip_id, day_ids = create_day17_trip(
        client,
        auth_headers,
    )

    day_id = day_ids[0]

    schedules = [
        ("쇼핑", "16:00", "17:00", 0),
        ("오사카성", "09:00", "11:00", 1),
        ("점심", "12:00", "13:00", 2),
    ]

    for title, start, end, order in schedules:
        create_day17_schedule(
            client,
            auth_headers,
            day_id,
            title,
            start,
            end,
            order,
        )

    manual = get_trip_detail(
        client,
        auth_headers,
        trip_id,
        sort_by="manual",
    )

    by_time = get_trip_detail(
        client,
        auth_headers,
        trip_id,
        sort_by="time",
    )

    assert [
        s["title"]
        for s in manual["days"][0]["schedules"]
    ] == ["쇼핑", "오사카성", "점심"]

    assert [
        s["title"]
        for s in by_time["days"][0]["schedules"]
    ] == ["오사카성", "점심", "쇼핑"]


def test_trip_detail_sort_time_nulls_last(
    client,
    auth_headers,
):
    trip_id, day_ids = create_day17_trip(
        client,
        auth_headers,
    )

    day_id = day_ids[0]

    schedules = [
        ("시간 미정", None, None, 0),
        ("오전 관광", "09:00", "10:00", 1),
        ("오후 관광", "14:00", "15:00", 2),
    ]

    for title, start, end, order in schedules:
        create_day17_schedule(
            client,
            auth_headers,
            day_id,
            title,
            start,
            end,
            order,
        )

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
        sort_by="time",
    )

    assert [
        s["title"]
        for s in detail["days"][0]["schedules"]
    ] == ["오전 관광", "오후 관광", "시간 미정"]


def test_trip_detail_sort_invalid_option(
    client,
    auth_headers,
):
    trip_id, _ = create_day17_trip(
        client,
        auth_headers,
    )

    response = client.get(
        f"/trips/{trip_id}/detail",
        headers=auth_headers,
        params={"sort_by": "random"},
    )

    assert response.status_code == 422


def test_trip_detail_empty_days(
    client,
    auth_headers,
):
    trip_id, _ = create_day17_trip(
        client,
        auth_headers,
    )

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
        sort_by="time",
    )

    days = detail["days"]

    assert len(days) == 2

    assert all(
        day["schedules"] == []
        for day in days
    )


def test_trip_detail_sort_other_user_forbidden(
    client,
    auth_headers,
    second_auth_headers,
):
    trip_id, _ = create_day17_trip(
        client,
        auth_headers,
    )

    response = client.get(
        f"/trips/{trip_id}/detail",
        headers=second_auth_headers,
        params={"sort_by": "time"},
    )

    assert response.status_code == 404