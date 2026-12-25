
export interface TripCreateRequest {
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
}

export interface TripResponse {
  id: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  created_at: string;
  destination_latitude: number | null;
  destination_longitude: number | null;
}
