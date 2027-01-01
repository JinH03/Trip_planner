
import type {
  PlaceAttribution,
  PlaceSource,
} from "@/types/place";

export interface TripMapMarker {
  scheduleId: number;
  dayId: number;
  dayNumber: number;
  date: string;
  orderNumber: number;

  title: string;
  placeName: string;
  address: string | null;

  latitude: number;
  longitude: number;

  startTime: string | null;
  endTime: string | null;
  memo: string | null;

  source?: PlaceSource;
  attributions?: PlaceAttribution[];
}

export interface TripMapMarkerGroup {
  id: string;

  latitude: number;
  longitude: number;

  markers: TripMapMarker[];

  dayNumbers: number[];
}

export interface TripMapDay {
  id: number;
  dayNumber: number;
  date: string;
}

export type MapDayFilter =
  | "all"
  | number;

export interface TripMapProps {
  markers: TripMapMarker[];

  selectedDay?: MapDayFilter;
}
export interface TripMapSectionProps {
  days: TripMapDay[];

  markers: TripMapMarker[];

  totalScheduleCount: number;
}
