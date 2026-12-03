"use client";

import { useState } from "react";
import { API_BASE_URL, getReadiness } from "@/lib/api";
import type { ReadinessResponse } from "@/types/health";

export default function HealthStatus() {
  const [health, setHealth] =
    useState<ReadinessResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkHealth() {
    setLoading(true);
    setError(null);
    setHealth(null);

    try {
      const data = await getReadiness();
      setHealth(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unknown error occurred",
      );
    } finally {
      setLoading(false);
    }
  }

  const services = [
    {
      name: "FastAPI",
      connected: health?.status === "ok",
    },
    {
      name: "PostgreSQL",
      connected: health?.services.database === "up",
    },
    {
      name: "Redis",
      connected: health?.services.redis === "up",
    },
  ];

  return (
    <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">
        Backend Connection
      </h2>

      <p className="mt-2 break-all text-sm text-slate-500">
        {API_BASE_URL}
      </p>

      <div className="mt-6 space-y-3">
        {services.map((service) => (
          <div
            key={service.name}
            className="flex items-center justify-between rounded-lg bg-slate-50 p-4"
          >
            <span className="font-medium text-slate-700">
              {service.name}
            </span>

            <span
              className={`text-sm font-semibold ${
                service.connected
                  ? "text-emerald-600"
                  : "text-slate-500"
              }`}
            >
              {loading
                ? "Checking..."
                : service.connected
                  ? "Connected"
                  : health
                    ? "Unavailable"
                    : "Unknown"}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={checkHealth}
        disabled={loading}
        className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Checking..." : "Check Connection"}
      </button>
    </section>
  );
}