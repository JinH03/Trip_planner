import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "내 여행",
};

export default function TripsPage() {
  return (
    <PagePlaceholder
      title="내 여행"
      description="나의 여행 계획과 일정을 관리하세요."
      icon="✈️"
      developmentDay={39}
    />
  );
}