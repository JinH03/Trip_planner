import { ApiError } from "@/lib/api";

export function getApiErrorMessage(
  error: unknown,
  fallback = "요청을 처리하지 못했습니다.",
): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return (
          error.message ||
          "요청 내용을 확인해 주세요."
        );

      case 401:
        return (
          "로그인이 필요하거나 " +
          "인증 정보가 만료되었습니다."
        );

      case 403:
        return "접근 권한이 없습니다.";

      case 404:
        return (
          "요청한 정보를 찾을 수 없습니다."
        );

      case 409:
        return (
          error.message ||
          "현재 데이터 상태와 충돌했습니다."
        );

      case 422:
        return "입력한 정보를 확인해 주세요.";

      case 429:
        return (
          "요청이 너무 많습니다. " +
          "잠시 후 다시 시도해 주세요."
        );

      case 500:
        return (
          "서버 내부 오류가 발생했습니다."
        );

      case 502:
      case 503:
      case 504:
        return (
          "서비스 연결이 원활하지 않습니다. " +
          "잠시 후 다시 시도해 주세요."
        );

      default:
        return fallback;
    }
  }

  if (error instanceof Error) {
    if (error.name === "TimeoutError") {
      return (
        "요청 시간이 초과되었습니다. " +
        "잠시 후 다시 시도해 주세요."
      );
    }

    if (error.name === "AbortError") {
      return "요청이 취소되었습니다.";
    }

    if (error instanceof TypeError) {
      return (
        "요청을 처리하지 못했습니다. " +
        "네트워크 연결을 확인해 주세요."
      );
    }
  }

  return fallback;
}

export function isRetryableError(
  error: unknown,
): boolean {
  if (error instanceof ApiError) {
    return [
      408,
      429,
      500,
      502,
      503,
      504,
    ].includes(error.status);
  }

  if (error instanceof Error) {
    return (
      error.name === "TimeoutError" ||
      error instanceof TypeError
    );
  }

  return false;
}