
import type {
  HealthResponse,
  ReadinessResponse,
} from "@/types/health";

import { getAccessToken } from "@/lib/token";
import { notifyAuthExpired } from "@/lib/auth-events";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function getErrorMessage(
  response: Response,
): Promise<string> {
  try {
    const data = await response.json();

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (Array.isArray(data?.detail)) {
      return "입력값을 다시 확인해 주세요.";
    }
  } catch {
    // JSON 형식이 아닌 오류 응답 처리
  }

  return `API request failed: ${response.status}`;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = false,
): Promise<T> {
  const headers = new Headers(options.headers);

  let requestToken: string | null = null;

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (requiresAuth) {
    requestToken = getAccessToken();

    if (!requestToken) {
      notifyAuthExpired();

      throw new ApiError(
        401,
        "로그인이 필요합니다.",
      );
    }

    headers.set(
      "Authorization",
      `Bearer ${requestToken}`,
    );
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...options,
      headers,
      cache: "no-store",
      signal:
        options.signal ??
        AbortSignal.timeout(10000),
    },
  );

  if (!response.ok) {
    if (
      response.status === 401 &&
      requiresAuth &&
      requestToken === getAccessToken()
    ) {
      notifyAuthExpired();
    }

    const message =
      await getErrorMessage(response);

    throw new ApiError(
      response.status,
      message,
    );
  }

  // Day40: 응답 본문이 없는 성공 응답 처리
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>(
    "/health/live",
  );
}

export function getReadiness(): Promise<ReadinessResponse> {
  return apiFetch<ReadinessResponse>(
    "/health/ready",
  );
}
