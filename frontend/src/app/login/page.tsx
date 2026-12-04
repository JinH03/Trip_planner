import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "로그인",
};

export default function LoginPage() {
  return (
    <PagePlaceholder
      title="로그인"
      description="TripCS 계정으로 로그인하세요."
      icon="🔐"
      developmentDay={37}
    />
  );
}