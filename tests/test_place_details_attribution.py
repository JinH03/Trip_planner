
from unittest.mock import patch

import httpx
import pytest

from fastapi import HTTPException

from backend.services.place import (
    search_places_service,
)

from backend.services.place_details import (
    get_google_place_details,
)


def make_google_place():
    return {
        "id": "test-place-id",
        "displayName": {
            "text": "테스트 장소",
        },
        "formattedAddress": "서울특별시",
        "location": {
            "latitude": 37.5665,
            "longitude": 126.9780,
        },
        "primaryType": "tourist_attraction",
        "attributions": [
            {
                "provider": "Example Provider",
                "providerUri": "https://example.com",
            }
        ],
    }


@pytest.fixture
def mock_details_api(monkeypatch):

    monkeypatch.setattr(
        "backend.services.place_details.GOOGLE_PLACES_API_KEY",
        "test-api-key",
    )

    with patch(
        "backend.services.place_details.httpx.get"
    ) as mock_get:

        yield mock_get


def make_response(data):

    return httpx.Response(
        status_code=200,
        json=data,
        request=httpx.Request(
            "GET",
            "https://places.googleapis.com/v1/places/test-place-id",
        ),
    )


def test_details_returns_attributions(
    mock_details_api,
):

    mock_details_api.return_value = make_response(
        make_google_place()
    )

    result = get_google_place_details(
        "test-place-id"
    )

    assert result.name == "테스트 장소"

    assert result.external_place_id == "test-place-id"

    assert len(result.attributions) == 1

    assert (
        result.attributions[0].provider
        == "Example Provider"
    )

    assert (
        result.attributions[0].provider_uri
        == "https://example.com"
    )


def test_details_requests_attribution_field(
    mock_details_api,
):

    mock_details_api.return_value = make_response(
        make_google_place()
    )

    get_google_place_details("test-place-id")

    headers = (
        mock_details_api.call_args.kwargs["headers"]
    )

    field_mask = headers["X-Goog-FieldMask"]

    assert "attributions" in field_mask.split(",")


def test_details_without_attributions(
    mock_details_api,
):

    data = make_google_place()

    data.pop("attributions")

    mock_details_api.return_value = make_response(
        data
    )

    result = get_google_place_details(
        "test-place-id"
    )

    assert result.attributions == []


def test_details_removes_duplicate_attributions(
    mock_details_api,
):

    data = make_google_place()

    data["attributions"] *= 2

    mock_details_api.return_value = make_response(
        data
    )

    result = get_google_place_details(
        "test-place-id"
    )

    assert len(result.attributions) == 1


def test_details_rejects_unsafe_attribution_uri(
    mock_details_api,
):

    data = make_google_place()

    data["attributions"][0]["providerUri"] = (
        "javascript:alert(1)"
    )

    mock_details_api.return_value = make_response(
        data
    )

    result = get_google_place_details(
        "test-place-id"
    )

    assert len(result.attributions) == 1

    assert (
        result.attributions[0].provider_uri
        is None
    )


@pytest.mark.parametrize(
    "data",
    [
        [],
        "invalid",
        None,
        {
            "id": "test-place-id",
            "displayName": "invalid",
        },
        {
            "id": "test-place-id",
            "location": "invalid",
        },
    ],
)
def test_details_invalid_response_returns_502(
    mock_details_api,
    data,
):

    mock_details_api.return_value = make_response(
        data
    )

    with pytest.raises(HTTPException) as exc:

        get_google_place_details(
            "test-place-id"
        )

    assert exc.value.status_code == 502


def test_search_returns_attributions():

    with patch(
        "backend.services.place.request_google_places",
        return_value={
            "places": [
                make_google_place()
            ]
        },
    ) as mock_search:

        results = search_places_service(
            "테스트 장소"
        )

    assert len(results) == 1

    assert len(results[0].attributions) == 1

    assert (
        results[0].attributions[0].provider
        == "Example Provider"
    )

    assert (
        results[0].attributions[0].provider_uri
        == "https://example.com"
    )

    field_mask = (
        mock_search.call_args.kwargs["field_mask"]
    )

    assert (
        "places.attributions"
        in field_mask.split(",")
    )


def test_search_without_attributions():

    data = make_google_place()

    data.pop("attributions")

    with patch(
        "backend.services.place.request_google_places",
        return_value={
            "places": [data]
        },
    ):

        results = search_places_service(
            "테스트 장소"
        )

    assert len(results) == 1

    assert results[0].attributions == []
