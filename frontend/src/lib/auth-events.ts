
export const AUTH_EXPIRED_EVENT =
  "tripcs:auth-expired";

export function notifyAuthExpired(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new Event(AUTH_EXPIRED_EVENT),
  );
}
