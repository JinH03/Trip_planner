
import pytest

from backend.services.place_attribution import (
    normalize_provider_uri,
    parse_place_attributions,
)


@pytest.mark.parametrize(
    "value",
    [
        None,
        "",
        "   ",
        123,
        {},
        "javascript:alert(1)",
        "data:text/html,test",
        "ftp://example.com",
        "https://",
        "https://user:password@example.com",
        "https://[invalid",
    ],
)
def test_normalize_invalid_provider_uri(value):

    assert normalize_provider_uri(value) is None


@pytest.mark.parametrize(
    "value",
    [
        "https://example.com",
        "http://example.com",
        "https://example.com/provider",
    ],
)
def test_normalize_valid_provider_uri(value):

    assert normalize_provider_uri(value) == value


def test_normalize_provider_uri_strips_whitespace():

    assert normalize_provider_uri(
        " https://example.com "
    ) == "https://example.com"


@pytest.mark.parametrize(
    "value",
    [None, [], {}, "", 123],
)
def test_parse_empty_attributions(value):

    assert parse_place_attributions(value) == []


def test_parse_valid_attribution():

    result = parse_place_attributions(
        [
            {
                "provider": "Example Provider",
                "providerUri": "https://example.com",
            }
        ]
    )

    assert len(result) == 1

    assert result[0].provider == "Example Provider"

    assert (
        result[0].provider_uri
        == "https://example.com"
    )


def test_parse_multiple_attributions():

    result = parse_place_attributions(
        [
            {
                "provider": "Provider A",
                "providerUri": "https://example.com/a",
            },
            {
                "provider": "Provider B",
                "providerUri": "https://example.com/b",
            },
        ]
    )

    assert len(result) == 2

    assert result[0].provider == "Provider A"
    assert result[1].provider == "Provider B"


def test_parse_duplicate_attributions():

    attribution = {
        "provider": "Example Provider",
        "providerUri": "https://example.com",
    }

    result = parse_place_attributions(
        [attribution, attribution]
    )

    assert len(result) == 1


def test_parse_invalid_attribution_items():

    result = parse_place_attributions(
        [
            None,
            "invalid",
            {},
            {"provider": ""},
            {"provider": "   "},
            {"provider": 123},
        ]
    )

    assert result == []


def test_parse_attribution_without_uri():

    result = parse_place_attributions(
        [
            {
                "provider": "Example Provider",
            }
        ]
    )

    assert len(result) == 1

    assert result[0].provider_uri is None


def test_parse_attribution_with_unsafe_uri():

    result = parse_place_attributions(
        [
            {
                "provider": "Example Provider",
                "providerUri": "javascript:alert(1)",
            }
        ]
    )

    assert len(result) == 1

    assert result[0].provider == "Example Provider"

    assert result[0].provider_uri is None


def test_parse_provider_strips_whitespace():

    result = parse_place_attributions(
        [
            {
                "provider": " Example Provider ",
            }
        ]
    )

    assert result[0].provider == "Example Provider"
