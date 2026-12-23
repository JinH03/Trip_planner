
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

import { register, verifyEmail } from "@/lib/auth";
import { ApiError } from "@/lib/api";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function RegisterForm() {
  const router = useRouter();

  const [step, setStep] = useState<
    "register" | "verify"
  >("register");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleError(err: unknown) {
    if (err instanceof ApiError) {
      if (err.status === 429) {
        setError(
          "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
        );
      } else {
        setError(err.message);
      }
    } else {
      setError(
        "요청에 실패했습니다. 서버 연결을 확인해 주세요.",
      );
    }
  }

  async function handleRegister(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!email.trim() || !password) {
      setError("이메일과 비밀번호를 입력해 주세요.");
      return;
    }

    if (password.length < 8) {
      setError("비밀번호는 8자 이상이어야 합니다.");
      return;
    }

    if (password !== confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    setLoading(true);

    try {
      const normalizedEmail = email.trim();

      const user = await register({
        email: normalizedEmail,
        password,
      });

      setEmail(user.email ?? normalizedEmail);
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);

      if (user.email_verified) {
        router.replace("/login");
        return;
      }

      setStep("verify");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!code.trim()) {
      setError("인증 코드를 입력해 주세요.");
      return;
    }

    setLoading(true);

    try {
      await verifyEmail({
        email: email.trim(),
        code: code.trim(),
      });

      setCode("");

      router.replace("/login");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <span
            className="text-4xl"
            aria-hidden="true"
          >
            {step === "register" ? "👤" : "✉️"}
          </span>

          <h1 className="mt-4 text-3xl font-bold">
            {step === "register"
              ? "회원가입"
              : "이메일 인증"}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {step === "register"
              ? "TripCS와 새로운 여행을 시작하세요."
              : "이메일로 받은 인증 코드를 입력하세요."}
          </p>
        </div>

        {step === "register" ? (
          <form
            onSubmit={handleRegister}
            className="mt-8 space-y-5"
          >
            <div>
              <label
                htmlFor="register-email"
                className="mb-2 block text-sm font-medium"
              >
                이메일
              </label>

              <input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="example@email.com"
                required
                disabled={loading}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="mb-2 block text-sm font-medium"
              >
                비밀번호
              </label>

              <div className="relative">
                <input
                  id="register-password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="8자 이상 입력하세요"
                  required
                  minLength={8}
                  disabled={loading}
                  className={`${inputClass} pr-20`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
                  aria-controls="register-password"
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
                >
                  {showPassword ? "숨기기" : "보기"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm font-medium"
              >
                비밀번호 확인
              </label>

              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder="비밀번호를 다시 입력하세요"
                required
                disabled={loading}
                className={inputClass}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "가입 처리 중..." : "회원가입"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleVerify}
            className="mt-8 space-y-5"
          >
            <div
              role="status"
              className="rounded-lg bg-green-50 p-4 text-sm text-green-700"
            >
              회원가입이 완료되었습니다.
              이메일 인증을 진행해 주세요.
            </div>

            <div>
              <label
                htmlFor="verify-email"
                className="mb-2 block text-sm font-medium"
              >
                이메일
              </label>

              <input
                id="verify-email"
                type="email"
                value={email}
                readOnly
                className={`${inputClass} bg-slate-100`}
              />
            </div>

            <div>
              <label
                htmlFor="verification-code"
                className="mb-2 block text-sm font-medium"
              >
                인증 코드
              </label>

              <input
                id="verification-code"
                type="text"
                autoComplete="one-time-code"
                value={code}
                onChange={(event) =>
                  setCode(event.target.value)
                }
                placeholder="인증 코드를 입력하세요"
                required
                disabled={loading}
                className={inputClass}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "인증 중..." : "이메일 인증"}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
          이미 계정이 있으신가요?{" "}
          <Link
            href="/login"
            className="font-semibold text-blue-600 hover:underline"
          >
            로그인
          </Link>
        </div>
      </div>
    </section>
  );
}
