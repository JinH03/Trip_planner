import type { Metadata } from "next";

import FavoriteList from "@/components/FavoriteList";

export const metadata: Metadata = {
  title: "즐겨찾기",
  description:
    "저장한 여행 장소를 한곳에서 관리하세요.",
};

export default function FavoritesPage() {
  return <FavoriteList />;
}