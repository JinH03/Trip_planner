
import type { Metadata } from "next";
import RegisterForm from "@/components/RegisterForm";

export const metadata: Metadata = {
  title: "회원가입",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
