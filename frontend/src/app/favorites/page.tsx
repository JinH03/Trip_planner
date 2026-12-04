import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "즐겨찾기",
};

export default function FavoritesPage() {
  return (
    <PagePlaceholder
      title="즐겨찾기"
      description="저장한 여행 장소를 한곳에서 관리하세요."
      icon="❤️"
      developmentDay={43}
    />
  );
}