import pytest

from backend.models import Place


pytestmark = pytest.mark.usefixtures(
    "mock_google_place_details"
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
            "external_place_id": "day18-osaka-castle",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["source"] == "google"
    assert data["name"] == "Google 장소"

    return data["id"]


# ==========================================
# 즐겨찾기 생성
# ==========================================


def test_create_favorite(client, auth_headers):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert response.status_code == 201

    data = response.json()

    assert data["place_id"] == place_id
    assert data["place"]["id"] == place_id
    assert data["place"]["source"] == "google"
    assert data["place"]["name"] == "Google 장소"

    assert (
        data["place"]["external_place_id"]
        == "day18-osaka-castle"
    )

    assert data["place"]["address"] is None
    assert data["place"]["latitude"] is None
    assert data["place"]["longitude"] is None
    assert data["place"]["category"] is None


# ==========================================
# 즐겨찾기 목록 조회
# ==========================================


def test_get_favorites(client, auth_headers):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    create_response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert create_response.status_code == 201

    response = client.get(
        "/favorites",
        headers=auth_headers,
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["place_id"] == place_id
    assert data[0]["place"]["source"] == "google"

    assert (
        data[0]["place"]["external_place_id"]
        == "day18-osaka-castle"
    )


# ==========================================
# 중복 즐겨찾기 방지
# ==========================================


def test_duplicate_favorite(client, auth_headers):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    first = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    second = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert first.status_code == 201
    assert second.status_code == 409

    response = client.get(
        "/favorites",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


# ==========================================
# 즐겨찾기 삭제
# ==========================================


def test_delete_favorite(
    client,
    db,
    auth_headers,
):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    create_response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert create_response.status_code == 201

    response = client.delete(
        f"/favorites/{place_id}",
        headers=auth_headers,
    )

    assert response.status_code == 204

    favorites = client.get(
        "/favorites",
        headers=auth_headers,
    )

    assert favorites.status_code == 200
    assert favorites.json() == []

    # 즐겨찾기 관계만 삭제되어야 한다.
    # Place 데이터 자체는 유지한다.
    stored_place = db.get(Place, place_id)

    assert stored_place is not None


def test_delete_nonexistent_favorite(
    client,
    auth_headers,
):
    response = client.delete(
        "/favorites/99999",
        headers=auth_headers,
    )

    assert response.status_code == 404


# ==========================================
# 입력값 및 인증 검증
# ==========================================


def test_favorite_invalid_place(
    client,
    auth_headers,
):
    response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": 99999},
    )

    assert response.status_code == 404


def test_favorite_invalid_place_id_validation(
    client,
    auth_headers,
):
    response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": -1},
    )

    assert response.status_code == 422


def test_favorite_requires_auth(client):
    response = client.get("/favorites")

    assert response.status_code == 401


def test_create_favorite_requires_auth(client):
    response = client.post(
        "/favorites",
        json={"place_id": 1},
    )

    assert response.status_code == 401


def test_delete_favorite_requires_auth(client):
    response = client.delete("/favorites/1")

    assert response.status_code == 401


# ==========================================
# 사용자 데이터 격리
# ==========================================


def test_favorite_user_isolation(
    client,
    auth_headers,
    second_auth_headers,
):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    first = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert first.status_code == 201

    # 다른 사용자의 즐겨찾기 목록에는 나타나지 않는다.
    second_user_list = client.get(
        "/favorites",
        headers=second_auth_headers,
    )

    assert second_user_list.status_code == 200
    assert second_user_list.json() == []

    # 다른 사용자의 즐겨찾기를 삭제할 수 없다.
    delete_response = client.delete(
        f"/favorites/{place_id}",
        headers=second_auth_headers,
    )

    assert delete_response.status_code == 404

    # 원래 사용자의 즐겨찾기는 유지된다.
    first_user_list = client.get(
        "/favorites",
        headers=auth_headers,
    )

    assert first_user_list.status_code == 200
    assert len(first_user_list.json()) == 1

    assert (
        first_user_list.json()[0]["place_id"]
        == place_id
    )


def test_two_users_can_favorite_same_place(
    client,
    db,
    auth_headers,
    second_auth_headers,
):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    first = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    second = client.post(
        "/favorites",
        headers=second_auth_headers,
        json={"place_id": place_id},
    )

    assert first.status_code == 201
    assert second.status_code == 201

    assert first.json()["place_id"] == place_id
    assert second.json()["place_id"] == place_id

    assert first.json()["id"] != second.json()["id"]

    # 장소는 중복 생성되지 않는다.
    assert db.query(Place).count() == 1


# ==========================================
# Day45 장소 저장 정책 검증
# ==========================================


def test_favorite_does_not_store_google_content(
    client,
    db,
    auth_headers,
):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert response.status_code == 201

    stored_place = db.get(Place, place_id)

    assert stored_place is not None
    assert stored_place.source == "google"
    assert stored_place.name == "Google 장소"

    assert (
        stored_place.external_place_id
        == "day18-osaka-castle"
    )

    assert stored_place.address is None
    assert stored_place.latitude is None
    assert stored_place.longitude is None
    assert stored_place.category is None


def test_delete_favorite_preserves_other_user_favorite(
    client,
    auth_headers,
    second_auth_headers,
):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    first = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    second = client.post(
        "/favorites",
        headers=second_auth_headers,
        json={"place_id": place_id},
    )

    assert first.status_code == 201
    assert second.status_code == 201

    delete_response = client.delete(
        f"/favorites/{place_id}",
        headers=auth_headers,
    )

    assert delete_response.status_code == 204

    first_list = client.get(
        "/favorites",
        headers=auth_headers,
    )

    second_list = client.get(
        "/favorites",
        headers=second_auth_headers,
    )

    assert first_list.status_code == 200
    assert second_list.status_code == 200

    assert first_list.json() == []
    assert len(second_list.json()) == 1

    assert (
        second_list.json()[0]["place_id"]
        == place_id
    )


def test_get_favorites_does_not_call_google_details(
    client,
    auth_headers,
    mock_google_place_details,
):
    place_id = create_test_place(
        client,
        auth_headers,
    )

    create_response = client.post(
        "/favorites",
        headers=auth_headers,
        json={"place_id": place_id},
    )

    assert create_response.status_code == 201

    mock_google_place_details.reset_mock()

    response = client.get(
        "/favorites",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1

    # 즐겨찾기 목록은 저장된 참조 정보만 반환한다.
    # 실제 장소 정보는 별도의 Details API에서 조회한다.
    mock_google_place_details.assert_not_called()