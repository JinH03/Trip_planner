
import { apiFetch } from "@/lib/api";

import type {
  RegisterRequest,
  UserResponse,
  LoginRequest,
  TokenResponse,
  VerifyEmailRequest,
} from "@/types/auth";

export function register(
  data: RegisterRequest,
): Promise<UserResponse> {
  return apiFetch<UserResponse>("/users", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

export function login(
  data: LoginRequest,
): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

export function verifyEmail(
  data: VerifyEmailRequest,
): Promise<unknown> {
  return apiFetch<unknown>("/auth/verify-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

export function getMe(): Promise<UserResponse> {
  return apiFetch<UserResponse>(
    "/users/me",
    {
      method: "GET",
    },
    true,
  );
}
