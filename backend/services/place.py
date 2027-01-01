
import os
import time

import httpx

from dotenv import load_dotenv
from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.models import Place

from backend.schemas.place import (
    PlaceCreate,
    PlaceSearchResult,
)

from backend.services.place_attribution import (
    parse_place_attributions,
)

from backend.services.place_details import (
    get_google_place_details,
)


load_dotenv()

GOOGLE_PLACES_API_KEY = os.getenv(
    "GOOGLE_PLACES_API_KEY"
)

GOOGLE_PLACES_SEARCH_URL = (
    "https://places.googleapis.com/v1/places:searchText"
)


def request_google_places(
    body: dict,
    field_mask: str,
) -> dict:

    if not GOOGLE_PLACES_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="Google Places API key is not configured",
        )

    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask": field_mask,
    }

    max_attempts = 3

    for attempt in range(max_attempts):
        try:
            response = httpx.post(
                GOOGLE_PLACES_SEARCH_URL,
                headers=headers,
                json=body,
                timeout=10.0,
            )

            response.raise_for_status()

            return response.json()

        except httpx.TimeoutException as exc:
            if attempt == max_attempts - 1:
                raise HTTPException(
                    status_code=504,
                    detail="Google Places API timeout",
                ) from exc

        except httpx.HTTPStatusError as exc:
            google_status = exc.response.status_code

            if google_status == 429 or google_status >= 500:
                if attempt == max_attempts - 1:
                    raise HTTPException(
                        status_code=503,
                        detail="Google Places API temporarily unavailable",
                    ) from exc
            else:
                raise HTTPException(
                    status_code=502,
                    detail="Google Places API request failed",
                ) from exc

        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=502,
                detail="Google Places API connection failed",
            ) from exc

        except ValueError as exc:
            raise HTTPException(
                status_code=502,
                detail="Invalid Google Places API response",
            ) from exc

        time.sleep(0.2 * (2 ** attempt))

    raise RuntimeError("Unexpected retry state")


def resolve_destination_coordinates(
    destination: str,
) -> tuple[float | None, float | None]:

    body = {
        "textQuery": destination,
        "languageCode": "ko",
        "pageSize": 1,
    }

    data = request_google_places(
        body=body,
        field_mask="places.location",
    )

    places = data.get("places", [])

    if not places:
        return None, None

    location = places[0].get("location", {})

    return (
        location.get("latitude"),
        location.get("longitude"),
    )


def search_places_service(
    query: str,
    latitude: float | None = None,
    longitude: float | None = None,
) -> list[PlaceSearchResult]:

    query = query.strip()

    if not query:
        return []

    body = {
        "textQuery": query,
        "languageCode": "ko",
        "pageSize": 5,
    }

    if latitude is not None and longitude is not None:
        body["locationBias"] = {
            "circle": {
                "center": {
                    "latitude": latitude,
                    "longitude": longitude,
                },
                "radius": 10000.0,
            }
        }

    field_mask = (
        "places.id,"
        "places.displayName,"
        "places.formattedAddress,"
        "places.location,"
        "places.primaryType,"
        "places.attributions"
    )

    data = request_google_places(
        body=body,
        field_mask=field_mask,
    )

    results = []

    for place in data.get("places", [])[:5]:

        place_id = place.get("id")

        if not place_id:
            continue

        display_name = place.get("displayName", {})
        location = place.get("location", {})

        attributions = parse_place_attributions(
            place.get("attributions")
        )

        results.append(
            PlaceSearchResult(
                name=display_name.get("text", ""),
                address=place.get("formattedAddress"),
                latitude=location.get("latitude"),
                longitude=location.get("longitude"),
                category=place.get("primaryType"),
                external_place_id=place_id,
                attributions=attributions,
            )
        )

    return results


def create_place_service(
    db: Session,
    place_data: PlaceCreate,
) -> Place:

    external_place_id = place_data.external_place_id

    if not external_place_id:
        raise HTTPException(
            status_code=400,
            detail="Google Place ID is required",
        )

    # 기존 장소는 내부 PK를 유지한다.
    existing_place = (
        db.query(Place)
        .filter(
            Place.external_place_id == external_place_id,
            Place.source == "google",
        )
        .first()
    )

    if existing_place:
        return existing_place

    # 클라이언트가 전달한 ID를 Google API로 검증한다.
    details = get_google_place_details(
        external_place_id
    )

    new_place = Place(
        name="Google 장소",
        address=None,
        latitude=None,
        longitude=None,
        category=None,
        external_place_id=details.external_place_id,
        source="google",
    )

    try:
        db.add(new_place)
        db.commit()
        db.refresh(new_place)

        return new_place

    except Exception:
        db.rollback()
        raise
