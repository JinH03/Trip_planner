
import type { Metadata } from "next";

import { notFound } from "next/navigation";

import TripDetail from "@/components/TripDetail";

export const metadata: Metadata = {
  title: "여행 상세",
};

interface TripDetailPageProps {
  params: Promise<{
    tripId: string;
  }>;
}

export default async function TripDetailPage({
  params,
}: TripDetailPageProps) {
  const { tripId } = await params;

  const id = Number(tripId);

  if (
    !/^[1-9]\d*$/.test(tripId) ||
    !Number.isSafeInteger(id)
  ) {
    notFound();
  }

  return <TripDetail key={id} tripId={id} />;
}
