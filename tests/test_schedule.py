import pytest

from backend.models import Place, Schedule


# ==========================================
# 공통 테스트 Helper
# ==========================================


def create_trip(client, auth_headers):
    response = client.post(
        "/trips",
        headers=auth_headers,
        json={
            "title": "오사카 여행",
            "destination": "오사카",
            "start_date": "2026-10-10",
            "end_date": "2026-10-11",
        },
    )

    assert response.status_code == 201

    return response.json()["id"]


def get_trip_detail(client, auth_headers, trip_id):
    response = client.get(
        f"/trips/{trip_id}/detail",
        headers=auth_headers,
    )

    assert response.status_code == 200

    return response.json()


def create_trip_and_get_day_id(client, auth_headers):
    trip_id = create_trip(client, auth_headers)

    detail = get_trip_detail(
        client,
        auth_headers,
        trip_id,
    )

    return detail["days"][0]["id"]


def schedule_url(trip_day_id):
    return f"/trip-days/{trip_day_id}/schedules"


def create_test_schedule(
    client,
    auth_headers,
    trip_day_id,
    **overrides,
):
    data = {
        "title": "오사카성 관광",
        "start_time": "09:00:00",
        "end_time": "11:00:00",
        "place": None,
        "place_id": None,
        "memo": None,
        "order_index": 0,
    }

    data.update(overrides)

    return client.post(
        schedule_url(trip_day_id),
        headers=auth_headers,
        json=data,
    )


def create_test_place(client, auth_headers):
    response = client.post(
        "/places",
        headers=auth_headers,
        json={
            "name": "오사카성",
            "address": "Osaka, Japan",
            "latitude": 34.6873,
            "longitude": 135.5262,
            "category": "castle",
            "external_place_id": "test-osaka-castle",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["source"] == "google"
    assert data["name"] == "Google 장소"

    return data


def assert_google_place_reference(data, place_id):
    assert data["place"] is None
    assert data["place_id"] == place_id

    place_info = data["place_info"]

    assert place_info is not None
    assert place_info["id"] == place_id
    assert place_info["source"] == "google"
    assert place_info["name"] == "Google 장소"

    assert (
        place_info["external_place_id"]
        == "test-osaka-castle"
    )

    assert place_info["address"] is None
    assert place_info["latitude"] is None
    assert place_info["longitude"] is None
    assert place_info["category"] is None


# ==========================================
# Schedule CRUD
# ==========================================


def test_create_schedule(client, auth_headers):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="오사카성",
        place="오사카성",
        memo="사진 찍기",
    )

    assert response.status_code == 201

    data = response.json()

    assert data["title"] == "오사카성"
    assert data["place"] == "오사카성"
    assert data["place_id"] is None
    assert data["place_info"] is None
    assert data["memo"] == "사진 찍기"
    assert data["order_index"] == 0


def test_update_schedule(client, auth_headers):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place="오사카성",
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    response = client.put(
        f"{schedule_url(day_id)}/{schedule_id}",
        headers=auth_headers,
        json={
            "title": "도톤보리",
            "start_time": "18:00:00",
            "end_time": "20:00:00",
            "place": "도톤보리",
            "place_id": None,
            "memo": "저녁 먹기",
            "order_index": 1,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["title"] == "도톤보리"
    assert data["place"] == "도톤보리"
    assert data["place_id"] is None
    assert data["memo"] == "저녁 먹기"
    assert data["order_index"] == 1


def test_delete_schedule(client, auth_headers):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client, auth_headers, day_id
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    url = f"{schedule_url(day_id)}/{schedule_id}"

    response = client.delete(
        url,
        headers=auth_headers,
    )

    assert response.status_code == 204

    response = client.get(
        url,
        headers=auth_headers,
    )

    assert response.status_code == 404


# ==========================================
# 입력값 검증
# ==========================================


def test_create_schedule_with_blank_title(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="   ",
    )

    assert response.status_code == 422


def test_create_schedule_with_negative_order_index(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        order_index=-1,
    )

    assert response.status_code == 422


def test_create_schedule_with_invalid_place_id(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place_id=999999,
    )

    assert response.status_code == 400

    assert (
        response.json()["detail"]
        == "Invalid place_id"
    )


# ==========================================
# 일정 순서 변경
# ==========================================


def create_two_schedules(
    client,
    auth_headers,
    day_id,
):
    first = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="오사카성",
        start_time="09:00",
        end_time="11:00",
        order_index=0,
    )

    second = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="점심",
        start_time="12:00",
        end_time="13:00",
        order_index=1,
    )

    assert first.status_code == 201
    assert second.status_code == 201

    return first.json()["id"], second.json()["id"]


def test_reorder_schedules(client, auth_headers):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first_id, second_id = create_two_schedules(
        client, auth_headers, day_id
    )

    response = client.put(
        f"{schedule_url(day_id)}/reorder",
        headers=auth_headers,
        json={
            "schedules": [
                {
                    "schedule_id": first_id,
                    "order_index": 1,
                },
                {
                    "schedule_id": second_id,
                    "order_index": 0,
                },
            ]
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data[0]["id"] == second_id
    assert data[0]["order_index"] == 0

    assert data[1]["id"] == first_id
    assert data[1]["order_index"] == 1


def test_reorder_duplicate_schedule_id(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client, auth_headers, day_id
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    response = client.put(
        f"{schedule_url(day_id)}/reorder",
        headers=auth_headers,
        json={
            "schedules": [
                {
                    "schedule_id": schedule_id,
                    "order_index": 0,
                },
                {
                    "schedule_id": schedule_id,
                    "order_index": 1,
                },
            ]
        },
    )

    assert response.status_code == 400


def test_reorder_duplicate_order_index(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first_id, second_id = create_two_schedules(
        client, auth_headers, day_id
    )

    response = client.put(
        f"{schedule_url(day_id)}/reorder",
        headers=auth_headers,
        json={
            "schedules": [
                {
                    "schedule_id": first_id,
                    "order_index": 0,
                },
                {
                    "schedule_id": second_id,
                    "order_index": 0,
                },
            ]
        },
    )

    assert response.status_code == 400


def test_reorder_empty_schedules(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = client.put(
        f"{schedule_url(day_id)}/reorder",
        headers=auth_headers,
        json={"schedules": []},
    )

    assert response.status_code == 422


# ==========================================
# 일정 시간 검증
# ==========================================


def test_create_schedule_with_valid_time_range(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client, auth_headers, day_id
    )

    assert response.status_code == 201

    assert response.json()["start_time"] == "09:00:00"
    assert response.json()["end_time"] == "11:00:00"


def test_create_schedule_with_conflicting_time(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first = create_test_schedule(
        client, auth_headers, day_id
    )

    assert first.status_code == 201

    second = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="점심 식사",
        start_time="10:30",
        end_time="12:00",
        order_index=1,
    )

    assert second.status_code == 400

    assert second.json()["detail"] == (
        "Schedule time conflicts "
        "with an existing schedule"
    )


def test_create_schedule_without_conflicting_time(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first = create_test_schedule(
        client, auth_headers, day_id
    )

    assert first.status_code == 201

    second = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="도톤보리 관광",
        start_time="13:00",
        end_time="15:00",
        order_index=1,
    )

    assert second.status_code == 201


def test_create_schedule_with_adjacent_time(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first = create_test_schedule(
        client, auth_headers, day_id
    )

    assert first.status_code == 201

    second = create_test_schedule(
        client,
        auth_headers,
        day_id,
        title="점심 식사",
        start_time="11:00",
        end_time="12:00",
        order_index=1,
    )

    assert second.status_code == 201


def test_create_schedule_with_invalid_time_range(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        start_time="15:00",
        end_time="13:00",
    )

    assert response.status_code == 422


def test_update_schedule_with_conflicting_time(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    _, second_id = create_two_schedules(
        client, auth_headers, day_id
    )

    response = client.put(
        f"{schedule_url(day_id)}/{second_id}",
        headers=auth_headers,
        json={
            "title": "수정된 일정",
            "start_time": "10:30",
            "end_time": "12:00",
            "order_index": 1,
        },
    )

    assert response.status_code == 400


def test_update_schedule_excludes_itself_from_conflict(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client, auth_headers, day_id
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    response = client.put(
        f"{schedule_url(day_id)}/{schedule_id}",
        headers=auth_headers,
        json={
            "title": "수정된 일정",
            "start_time": "09:00",
            "end_time": "11:00",
            "order_index": 0,
        },
    )

    assert response.status_code == 200


def test_schedule_same_time_on_different_days(
    client,
    auth_headers,
):
    trip_id = create_trip(client, auth_headers)

    detail = get_trip_detail(
        client, auth_headers, trip_id
    )

    day1_id = detail["days"][0]["id"]
    day2_id = detail["days"][1]["id"]

    first = create_test_schedule(
        client, auth_headers, day1_id
    )

    second = create_test_schedule(
        client, auth_headers, day2_id
    )

    assert first.status_code == 201
    assert second.status_code == 201


def test_schedule_without_end_time(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first = create_test_schedule(
        client,
        auth_headers,
        day_id,
        end_time=None,
    )

    assert first.status_code == 201
    assert first.json()["end_time"] is None

    second = create_test_schedule(
        client,
        auth_headers,
        day_id,
        start_time="09:30",
        end_time="11:00",
        order_index=1,
    )

    assert second.status_code == 201


# ==========================================
# 일정 정렬
# ==========================================


def test_schedule_sort_manual_and_time(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    schedules = [
        ("쇼핑", "16:00", "17:00", 0),
        ("오사카성", "09:00", "11:00", 1),
        ("점심", "12:00", "13:00", 2),
    ]

    for title, start, end, order in schedules:
        response = create_test_schedule(
            client,
            auth_headers,
            day_id,
            title=title,
            start_time=start,
            end_time=end,
            order_index=order,
        )

        assert response.status_code == 201

    manual = client.get(
        schedule_url(day_id),
        headers=auth_headers,
        params={"sort_by": "manual"},
    )

    by_time = client.get(
        schedule_url(day_id),
        headers=auth_headers,
        params={"sort_by": "time"},
    )

    assert manual.status_code == 200
    assert by_time.status_code == 200

    assert [s["title"] for s in manual.json()] == [
        "쇼핑", "오사카성", "점심"
    ]

    assert [s["title"] for s in by_time.json()] == [
        "오사카성", "점심", "쇼핑"
    ]


def test_schedule_sort_time_nulls_last(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    schedules = [
        ("시간 미정", None, None, 0),
        ("오전 관광", "09:00", "10:00", 1),
        ("오후 관광", "14:00", "15:00", 2),
    ]

    for title, start, end, order in schedules:
        response = create_test_schedule(
            client,
            auth_headers,
            day_id,
            title=title,
            start_time=start,
            end_time=end,
            order_index=order,
        )

        assert response.status_code == 201

    response = client.get(
        schedule_url(day_id),
        headers=auth_headers,
        params={"sort_by": "time"},
    )

    assert response.status_code == 200

    assert [s["title"] for s in response.json()] == [
        "오전 관광", "오후 관광", "시간 미정"
    ]


def test_schedule_sort_invalid_option(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = client.get(
        schedule_url(day_id),
        headers=auth_headers,
        params={"sort_by": "random"},
    )

    assert response.status_code == 422


def test_schedule_sort_after_reorder(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    first_id, second_id = create_two_schedules(
        client, auth_headers, day_id
    )

    reordered = client.put(
        f"{schedule_url(day_id)}/reorder",
        headers=auth_headers,
        json={
            "schedules": [
                {
                    "schedule_id": first_id,
                    "order_index": 1,
                },
                {
                    "schedule_id": second_id,
                    "order_index": 0,
                },
            ]
        },
    )

    assert reordered.status_code == 200

    manual = client.get(
        schedule_url(day_id),
        headers=auth_headers,
        params={"sort_by": "manual"},
    )

    by_time = client.get(
        schedule_url(day_id),
        headers=auth_headers,
        params={"sort_by": "time"},
    )

    assert manual.status_code == 200
    assert by_time.status_code == 200

    assert [s["title"] for s in manual.json()] == [
        "점심", "오사카성"
    ]

    assert [s["title"] for s in by_time.json()] == [
        "오사카성", "점심"
    ]


# ==========================================
# 인증 및 사용자 데이터 격리
# ==========================================


def test_schedule_sort_other_user_forbidden(
    client,
    auth_headers,
    second_auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = client.get(
        schedule_url(day_id),
        headers=second_auth_headers,
        params={"sort_by": "time"},
    )

    assert response.status_code == 404


def test_schedule_requires_auth(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = client.get(
        schedule_url(day_id)
    )

    assert response.status_code == 401


def test_other_user_cannot_create_schedule(
    client,
    auth_headers,
    second_auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        second_auth_headers,
        day_id,
    )

    assert response.status_code == 404


def test_other_user_cannot_update_schedule(
    client,
    auth_headers,
    second_auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client, auth_headers, day_id
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    response = client.put(
        f"{schedule_url(day_id)}/{schedule_id}",
        headers=second_auth_headers,
        json={
            "title": "다른 사용자의 수정 요청",
            "order_index": 0,
        },
    )

    assert response.status_code == 404


def test_other_user_cannot_delete_schedule(
    client,
    auth_headers,
    second_auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client, auth_headers, day_id
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    url = f"{schedule_url(day_id)}/{schedule_id}"

    response = client.delete(
        url,
        headers=second_auth_headers,
    )

    assert response.status_code == 404

    original = client.get(
        url,
        headers=auth_headers,
    )

    assert original.status_code == 200


# ==========================================
# Day45 Google 장소 참조 저장 정책
# ==========================================


def test_create_schedule_with_place(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    place = create_test_place(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place="오사카성",
        place_id=place["id"],
        memo="사진 찍기",
    )

    assert response.status_code == 201

    data = response.json()

    assert data["title"] == "오사카성 관광"
    assert data["memo"] == "사진 찍기"

    assert_google_place_reference(
        data, place["id"]
    )

    # 응답뿐 아니라 실제 테스트 DB도 확인한다.

    stored_schedule = db.get(
        Schedule, data["id"]
    )

    assert stored_schedule is not None
    assert stored_schedule.place is None

    assert (
        stored_schedule.place_id
        == place["id"]
    )


def test_trip_detail_contains_schedule_place_info(
    client,
    auth_headers,
    mock_google_place_details,
):
    trip_id = create_trip(client, auth_headers)

    detail = get_trip_detail(
        client, auth_headers, trip_id
    )

    day_id = detail["days"][0]["id"]

    place = create_test_place(
        client, auth_headers
    )

    created = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place="오사카성",
        place_id=place["id"],
    )

    assert created.status_code == 201

    detail = get_trip_detail(
        client, auth_headers, trip_id
    )

    schedule = detail["days"][0]["schedules"][0]

    assert_google_place_reference(
        schedule, place["id"]
    )


def test_update_schedule_with_google_place(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    created = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place="직접 입력 장소",
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    place = create_test_place(
        client, auth_headers
    )

    response = client.put(
        f"{schedule_url(day_id)}/{schedule_id}",
        headers=auth_headers,
        json={
            "title": "오사카성 관광",
            "start_time": "09:00",
            "end_time": "11:00",
            "place": "오사카성",
            "place_id": place["id"],
            "order_index": 0,
        },
    )

    assert response.status_code == 200

    assert_google_place_reference(
        response.json(), place["id"]
    )

    stored_schedule = db.get(
        Schedule, schedule_id
    )

    assert stored_schedule is not None
    assert stored_schedule.place is None

    assert (
        stored_schedule.place_id
        == place["id"]
    )


def test_update_schedule_removes_google_place_link(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    place = create_test_place(
        client, auth_headers
    )

    created = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place_id=place["id"],
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    response = client.put(
        f"{schedule_url(day_id)}/{schedule_id}",
        headers=auth_headers,
        json={
            "title": "호텔 체크인",
            "place": "직접 입력한 숙소",
            "place_id": None,
            "order_index": 0,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["place"] == "직접 입력한 숙소"
    assert data["place_id"] is None
    assert data["place_info"] is None

    stored_schedule = db.get(
        Schedule, schedule_id
    )

    assert stored_schedule is not None
    assert stored_schedule.place_id is None

    assert (
        stored_schedule.place
        == "직접 입력한 숙소"
    )

    # 연결만 해제되고 Place 자체는 유지된다.

    assert db.get(Place, place["id"]) is not None


def test_delete_schedule_preserves_linked_place(
    client,
    db,
    auth_headers,
    mock_google_place_details,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    place = create_test_place(
        client, auth_headers
    )

    created = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place_id=place["id"],
    )

    assert created.status_code == 201

    schedule_id = created.json()["id"]

    response = client.delete(
        f"{schedule_url(day_id)}/{schedule_id}",
        headers=auth_headers,
    )

    assert response.status_code == 204

    assert db.get(Schedule, schedule_id) is None

    assert db.get(Place, place["id"]) is not None


def test_schedule_read_does_not_call_google_details(
    client,
    auth_headers,
    mock_google_place_details,
):
    trip_id = create_trip(client, auth_headers)

    detail = get_trip_detail(
        client, auth_headers, trip_id
    )

    day_id = detail["days"][0]["id"]

    place = create_test_place(
        client, auth_headers
    )

    created = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place_id=place["id"],
    )

    assert created.status_code == 201

    mock_google_place_details.reset_mock()

    response = client.get(
        schedule_url(day_id),
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1

    assert_google_place_reference(
        response.json()[0], place["id"]
    )

    detail = get_trip_detail(
        client, auth_headers, trip_id
    )

    assert_google_place_reference(
        detail["days"][0]["schedules"][0],
        place["id"],
    )

    mock_google_place_details.assert_not_called()


def test_manual_place_name_is_trimmed(
    client,
    auth_headers,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place="  직접 입력 장소  ",
    )

    assert response.status_code == 201

    assert (
        response.json()["place"]
        == "직접 입력 장소"
    )

    assert response.json()["place_id"] is None


@pytest.mark.parametrize("place_name", [None, "", "   "])
def test_empty_manual_place_is_null(
    client,
    auth_headers,
    place_name,
):
    day_id = create_trip_and_get_day_id(
        client, auth_headers
    )

    response = create_test_schedule(
        client,
        auth_headers,
        day_id,
        place=place_name,
    )

    assert response.status_code == 201
    assert response.json()["place"] is None
    assert response.json()["place_id"] is None