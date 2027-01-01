
export type PlaceSource =
  | "google"
  | "manual"
  | "unknown";

export interface PlaceAttribution {
  provider: string;
  provider_uri: string | null;
}

export interface PlaceSearchResult {
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string | null;
  external_place_id: string | null;

  attributions?: PlaceAttribution[];
}

export type PlaceCreateRequest =
  PlaceSearchResult;

export interface PlaceResponse
  extends PlaceSearchResult {
  id: number;
  source: PlaceSource;
  created_at: string;
}

export interface PlaceSearchParams {
  query: string;
  trip_id?: number;
  latitude?: number;
  longitude?: number;
}
