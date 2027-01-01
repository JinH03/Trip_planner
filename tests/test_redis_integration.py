from unittest.mock import patch
from uuid import uuid4

import pytest

from backend.cache import get_redis_client
from backend.services.place import search_places_service


def test_real_redis_connection():
    """
    실제 Redis 서버 연결 및
    기본 데이터 저장 기능을 검증한다.
    """

    redis_client = get_redis_client()

    try:
        redis_client.ping()

    except Exception:
        pytest.skip("Real Redis server is not available")

    test_key = f"tripcs:test:{uuid4().hex}"

    try:
        redis_client.setex(
            test_key,
            60,
            "day45-test",
        )

        value = redis_client.get(test_key)

        assert value in (
            "day45-test",
            b"day45-test",
        )

        ttl = redis_client.ttl(test_key)

        assert 0 < ttl <= 60

    finally:
        redis_client.delete(test_key)


def test_place_search_does_not_cache_google_content():
    """
    장소 검색 결과가 Redis에 저장되지 않는지 검증한다.

    같은 검색어로 두 번 검색하더라도
    Google API 요청 함수가 두 번 호출되어야 한다.
    """

    redis_client = get_redis_client()

    try:
        redis_client.ping()

    except Exception:
        pytest.skip("Real Redis server is not available")

    query = f"day45-test-{uuid4().hex}"

    before_keys = set(
        redis_client.scan_iter(
            match="tripcs:places:*"
        )
    )

    mock_google_response = {
        "places": [
            {
                "id": "day45-place-1",
                "displayName": {
                    "text": "Day45 테스트 장소",
                },
                "formattedAddress": "Seoul, Korea",
                "location": {
                    "latitude": 37.5665,
                    "longitude": 126.9780,
                },
                "primaryType": "tourist_attraction",
            }
        ]
    }

    with patch(
        "backend.services.place.request_google_places",
        return_value=mock_google_response,
    ) as mock_google:

        first_result = search_places_service(query)

        second_result = search_places_service(query)

        # 동일 검색어라도 외부 API 요청 함수를 호출한다.
        assert mock_google.call_count == 2

    # 첫 번째 검색 결과 검증

    assert len(first_result) == 1

    assert first_result[0].name == "Day45 테스트 장소"

    assert (
        first_result[0].external_place_id
        == "day45-place-1"
    )

    # 두 번째 검색 결과 검증

    assert len(second_result) == 1

    assert second_result == first_result

    # 새로운 장소 캐시 키가 생성되지 않았는지 검증

    after_keys = set(
        redis_client.scan_iter(
            match="tripcs:places:*"
        )
    )

    new_keys = after_keys - before_keys

    assert not new_keys, (
        f"Unexpected place cache keys: {new_keys}"
    )