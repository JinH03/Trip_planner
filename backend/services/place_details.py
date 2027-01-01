
import os
import time
from urllib.parse import quote

import httpx

from dotenv import load_dotenv
from fastapi import HTTPException

from backend.schemas.place import GooglePlaceDetails

from backend.services.place_attribution import (
    parse_place_attributions,
)


load_dotenv()

GOOGLE_PLACES_API_KEY = os.getenv(
    "GOOGLE_PLACES_API_KEY"
)

GOOGLE_PLACE_DETAILS_URL = (
    "https://places.googleapis.com/v1/places"
)

FIELD_MASK = (
    "id,"
    "displayName,"
    "formattedAddress,"
    "location,"
    "primaryType,"
    "attributions"
)

MAX_ATTEMPTS = 3


def get_google_place_details(
    external_place_id: str,
) -> GooglePlaceDetails:

    if not GOOGLE_PLACES_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="Google Places API key is not configured",
        )

    external_place_id = external_place_id.strip()

    if not external_place_id:
        raise HTTPException(
            status_code=400,
            detail="Invalid Place ID",
        )

    encoded_place_id = quote(
        external_place_id,
        safe="",
    )

    url = (
        f"{GOOGLE_PLACE_DETAILS_URL}/"
        f"{encoded_place_id}"
    )

    headers = {
        "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask": FIELD_MASK,
    }

    for attempt in range(MAX_ATTEMPTS):
        try:
            response = httpx.get(
                url,
                headers=headers,
                params={"languageCode": "ko"},
                timeout=10.0,
            )

            response.raise_for_status()

            data = response.json()

            if not isinstance(data, dict):
                raise ValueError(
                    "Invalid place response"
                )

            display_name = data.get(
                "displayName"
            ) or {}

            location = data.get(
                "location"
            ) or {}

            if not isinstance(display_name, dict):
                raise ValueError(
                    "Invalid display name"
                )

            if not isinstance(location, dict):
                raise ValueError(
                    "Invalid location"
                )

            attributions = parse_place_attributions(
                data.get("attributions")
            )

            return GooglePlaceDetails(
                external_place_id=data["id"],
                name=display_name.get("text", ""),
                address=data.get("formattedAddress"),
                latitude=location.get("latitude"),
                longitude=location.get("longitude"),
                category=data.get("primaryType"),
                attributions=attributions,
            )

        except httpx.TimeoutException as exc:
            if attempt == MAX_ATTEMPTS - 1:
                raise HTTPException(
                    status_code=504,
                    detail="Google Places API timeout",
                ) from exc

        except httpx.HTTPStatusError as exc:
            status_code = exc.response.status_code

            if status_code == 404:
                raise HTTPException(
                    status_code=404,
                    detail="Google place not found",
                ) from exc

            if status_code == 429 or status_code >= 500:
                if attempt == MAX_ATTEMPTS - 1:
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

        except (ValueError, KeyError, TypeError) as exc:
            raise HTTPException(
                status_code=502,
                detail="Invalid Google Places API response",
            ) from exc

        time.sleep(0.2 * (2 ** attempt))

    raise RuntimeError("Unexpected retry state")
