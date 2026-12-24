
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ReactNode } from "react";

import {
  login as loginApi,
  getMe,
} from "@/lib/auth";

import { ApiError } from "@/lib/api";

import {
  getAccessToken,
  setAccessToken,
  removeAccessToken,
} from "@/lib/token";

import {
  AUTH_EXPIRED_EVENT,
} from "@/lib/auth-events";

import type {
  LoginRequest,
  UserResponse,
} from "@/types/auth";

interface AuthContextValue {
  user: UserResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authError: string | null;
  signIn: (data: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext =
  createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] =
    useState<UserResponse | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [authError, setAuthError] =
    useState<string | null>(null);

  const authVersion = useRef(0);

  useEffect(() => {
    let cancelled = false;

    function handleAuthExpired() {
      authVersion.current += 1;

      removeAccessToken();
      setUser(null);
      setAuthError(null);
      setIsLoading(false);
    }

    window.addEventListener(
      AUTH_EXPIRED_EVENT,
      handleAuthExpired,
    );

    const version = authVersion.current;

    async function initializeAuth() {
      try {
        const token = getAccessToken();

        if (!token) {
          return;
        }

        const currentUser = await getMe();

        if (
          !cancelled &&
          version === authVersion.current
        ) {
          setUser(currentUser);
        }
      } catch (error) {
        if (
          cancelled ||
          version !== authVersion.current
        ) {
          return;
        }

        if (
          error instanceof ApiError &&
          error.status === 401
        ) {
          removeAccessToken();
          setUser(null);
        } else {
          setAuthError(
            "인증 정보를 확인할 수 없습니다.",
          );
        }
      } finally {
        if (
          !cancelled &&
          version === authVersion.current
        ) {
          setIsLoading(false);
        }
      }
    }

    void initializeAuth();

    return () => {
      cancelled = true;

      window.removeEventListener(
        AUTH_EXPIRED_EVENT,
        handleAuthExpired,
      );
    };
  }, []);

  async function signIn(
    data: LoginRequest,
  ): Promise<void> {
    const version = ++authVersion.current;

    setAuthError(null);

    const response = await loginApi(data);

    if (version !== authVersion.current) {
      throw new Error(
        "로그인 요청이 취소되었습니다.",
      );
    }

    if (
      typeof response.access_token !== "string" ||
      !response.access_token
    ) {
      throw new Error(
        "유효하지 않은 인증 응답입니다.",
      );
    }

    setAccessToken(response.access_token);

    try {
      const currentUser = await getMe();

      if (version !== authVersion.current) {
        throw new Error(
          "인증 상태가 변경되었습니다.",
        );
      }

      setUser(currentUser);
    } catch (error) {
      if (version === authVersion.current) {
        removeAccessToken();
        setUser(null);
      }

      throw error;
    }
  }

  function logout(): void {
    authVersion.current += 1;

    removeAccessToken();
    setUser(null);
    setAuthError(null);
    setIsLoading(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        authError,
        signIn,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider",
    );
  }

  return context;
}
