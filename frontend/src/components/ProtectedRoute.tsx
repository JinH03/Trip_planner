
"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const router = useRouter();

  const {
    isAuthenticated,
    isLoading,
    authError,
  } = useAuth();

  useEffect(() => {
    if (
      !isLoading &&
      !isAuthenticated &&
      !authError
    ) {
      router.replace("/login");
    }
  }, [
    isLoading,
    isAuthenticated,
    authError,
    router,
  ]);

  if (isLoading) {
    return (
      <div
        role="status"
        className="mx-auto max-w-6xl px-6 py-20 text-center"
      >
        <p className="text-slate-500">
          인증 정보를 확인하고 있습니다...
        </p>
      </div>
    );
  }

  if (authError && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-20 text-center">
        <p role="alert" className="text-red-600">
          {authError}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        role="status"
        className="mx-auto max-w-6xl px-6 py-20 text-center"
      >
        <p className="text-slate-500">
          로그인 페이지로 이동하고 있습니다...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
