
import type { Metadata } from "next";

import TripList from "@/components/TripList";

export const metadata: Metadata = {
  title: "내 여행",
};

export default function TripsPage() {
  return <TripList />;
}
