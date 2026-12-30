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
}

export interface TripMapDay {
  id: number;
  dayNumber: number;
  date: string;
}

export type MapDayFilter = "all" | number;

export interface TripMapProps {
  markers: TripMapMarker[];
}

export interface TripMapSectionProps {
  days: TripMapDay[];
  markers: TripMapMarker[];
  totalScheduleCount: number;
}