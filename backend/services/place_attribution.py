
from urllib.parse import urlsplit

from backend.schemas.place import PlaceAttribution


def normalize_provider_uri(
    value: object,
) -> str | None:

    if not isinstance(value, str):
        return None

    value = value.strip()

    if not value:
        return None

    try:
        parsed = urlsplit(value)

        if parsed.scheme not in ("http", "https"):
            return None

        if not parsed.hostname:
            return None

        if parsed.username or parsed.password:
            return None

        return value

    except ValueError:
        return None


def parse_place_attributions(
    raw_attributions: object,
) -> list[PlaceAttribution]:

    if not isinstance(raw_attributions, list):
        return []

    results: list[PlaceAttribution] = []

    seen: set[tuple[str, str | None]] = set()

    for item in raw_attributions:

        if not isinstance(item, dict):
            continue

        provider = item.get("provider")

        if not isinstance(provider, str):
            continue

        provider = provider.strip()

        if not provider:
            continue

        provider_uri = normalize_provider_uri(
            item.get("providerUri")
        )

        key = (provider, provider_uri)

        if key in seen:
            continue

        seen.add(key)

        results.append(
            PlaceAttribution(
                provider=provider,
                provider_uri=provider_uri,
            )
        )

    return results
