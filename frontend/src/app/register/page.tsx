import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "회원가입",
};

export default function RegisterPage() {
  return (
    <PagePlaceholder
      title="회원가입"
      description="새로운 TripCS 계정을 만들어 보세요."
      icon="👤"
      developmentDay={37}
    />
  );
}