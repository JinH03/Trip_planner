
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


PlaceSource = Literal["google", "manual", "unknown"]


class PlaceAttribution(BaseModel):
    provider: str = Field(
        min_length=1,
    )

    provider_uri: str | None = None

    @field_validator("provider")
    @classmethod
    def validate_provider(cls, value: str):
        value = value.strip()

        if not value:
            raise ValueError(
                "Attribution provider cannot be empty"
            )

        return value


class PlaceCreate(BaseModel):
    name: str = Field(
        min_length=1,
        max_length=200,
    )

    address: str | None = Field(
        default=None,
        max_length=300,
    )

    latitude: float | None = Field(
        default=None,
        ge=-90,
        le=90,
    )

    longitude: float | None = Field(
        default=None,
        ge=-180,
        le=180,
    )

    category: str | None = Field(
        default=None,
        max_length=100,
    )

    external_place_id: str | None = Field(
        default=None,
        max_length=255,
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str):
        value = value.strip()

        if not value:
            raise ValueError(
                "Place name cannot be empty"
            )

        return value

    @field_validator("external_place_id")
    @classmethod
    def validate_external_place_id(
        cls,
        value: str | None,
    ):
        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError(
                "Place ID cannot be empty"
            )

        return value


class PlaceSearchResult(BaseModel):
    name: str
    address: str | None = None

    latitude: float | None = Field(
        default=None,
        ge=-90,
        le=90,
    )

    longitude: float | None = Field(
        default=None,
        ge=-180,
        le=180,
    )

    category: str | None = None
    external_place_id: str | None = None

    attributions: list[PlaceAttribution] = Field(
        default_factory=list,
    )


class PlaceResponse(PlaceSearchResult):
    id: int
    source: PlaceSource = "unknown"
    created_at: datetime

    model_config = {
        "from_attributes": True,
    }


class GooglePlaceDetails(PlaceSearchResult):
    external_place_id: str
