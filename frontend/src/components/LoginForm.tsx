
"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

import { login } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("이메일과 비밀번호를 입력해 주세요.");
      return;
    }

    setLoading(true);

    try {
      const response = await login({
        email: email.trim(),
        password,
      });

      if (
        typeof response.access_token !== "string" ||
        !response.access_token
      ) {
        throw new Error("유효하지 않은 인증 응답입니다.");
      }

      setSuccess(
        "로그인 API 연동 성공! 인증 토큰이 발급되었습니다.",
      );

      setPassword("");
      setShowPassword(false);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError(
            "이메일 또는 비밀번호를 확인해 주세요.",
          );
        } else if (err.status === 429) {
          setError(
            "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
          );
        } else {
          setError(err.message);
        }
      } else {
        setError(
          "로그인 요청에 실패했습니다. 서버 연결을 확인해 주세요.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <span className="text-4xl" aria-hidden="true">
            🔐
          </span>

          <h1 className="mt-4 text-3xl font-bold">
            로그인
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            TripCS에 다시 오신 것을 환영합니다.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5"
        >
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium"
            >
              이메일
            </label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="example@email.com"
              required
              disabled={loading}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium"
            >
              비밀번호
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="비밀번호를 입력하세요"
                required
                disabled={loading}
                className="w-full rounded-lg border border-slate-300 py-3 pl-4 pr-20 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword((prev) => !prev)
                }
                aria-controls="password"
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
              >
                {showPassword ? "숨기기" : "보기"}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
            >
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "로그인 중..." : "로그인"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
          아직 계정이 없으신가요?{" "}
          <Link
            href="/register"
            className="font-semibold text-blue-600 hover:underline"
          >
            회원가입
          </Link>
        </div>
      </div>
    </section>
  );
}
