"use client";

import { useState } from "react";

import {
  APIProvider,
  Map,
  Marker,
  InfoWindow,
  useApiLoadingStatus,
  APILoadingStatus,
} from "@vis.gl/react-google-maps";

import MapBoundsController from
  "@/components/MapBoundsController";

import {
  getDayColor,
  filterMapMarkers,
} from "@/utils/map";

import type {
  TripMapProps,
} from "@/types/map";

const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

function formatTime(
  time: string | null,
): string {
  return time
    ? time.slice(0, 5)
    : "";
}

function TripMapContent({
  markers,
}: TripMapProps) {
  const loadingStatus =
    useApiLoadingStatus();

  const [selectedScheduleId, setSelectedScheduleId] =
    useState<number | null>(null);

  const selectedMarker = markers.find(
    (marker) =>
      marker.scheduleId ===
      selectedScheduleId,
  );

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div
        role="alert"
        className="flex h-[420px] items-center justify-center rounded-xl border border-red-200 bg-red-50 p-6 text-center"
      >
        <div>
          <p className="font-semibold text-red-700">
            지도를 불러오지 못했습니다.
          </p>

          <p className="mt-2 text-sm text-red-600">
            Google Maps API 설정 및
            네트워크 연결을 확인해 주세요.
          </p>

          <button
            type="button"
            onClick={() =>
              window.location.reload()
            }
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (
    loadingStatus !== APILoadingStatus.LOADED
  ) {
    return (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl bg-slate-100"
      >
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />

          <p className="text-sm text-slate-500">
            Google 지도를 불러오고 있습니다...
          </p>
        </div>
      </div>
    );
  }

  const firstMarker = markers[0];

  if (!firstMarker) {
    return null;
  }

  return (
    <div className="relative isolate overflow-hidden rounded-xl border border-slate-200">
      <Map
        style={{
          width: "100%",
          height: "420px",
        }}
        defaultCenter={{
          lat: firstMarker.latitude,
          lng: firstMarker.longitude,
        }}
        defaultZoom={13}
        gestureHandling="cooperative"
        disableDefaultUI={false}
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={true}
        zoomControl={true}
      >
        <MapBoundsController
          markers={markers}
        />

        {markers.map((marker) => (
          <Marker
            key={marker.scheduleId}
            position={{
              lat: marker.latitude,
              lng: marker.longitude,
            }}
            title={`DAY ${marker.dayNumber} · ${marker.orderNumber}. ${marker.placeName}`}
            label={{
              text: String(
                marker.orderNumber,
              ),
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: "700",
            }}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 17,
              fillColor: getDayColor(
                marker.dayNumber,
              ),
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 3,
            }}
            onClick={() =>
              setSelectedScheduleId(
                marker.scheduleId,
              )
            }
          />
        ))}

        {selectedMarker && (
          <InfoWindow
            position={{
              lat: selectedMarker.latitude,
              lng: selectedMarker.longitude,
            }}
            pixelOffset={[0, -20]}
            maxWidth={280}
            onCloseClick={() =>
              setSelectedScheduleId(null)
            }
          >
            <div className="min-w-[180px] space-y-2 p-1">
              <span
                className="inline-block rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{
                  backgroundColor: getDayColor(
                    selectedMarker.dayNumber,
                  ),
                }}
              >
                DAY {selectedMarker.dayNumber}
                {" · "}
                일정 {selectedMarker.orderNumber}
              </span>

              <h3 className="text-base font-bold text-slate-900">
                {selectedMarker.title}
              </h3>

              <p className="font-semibold text-slate-700">
                📍 {selectedMarker.placeName}
              </p>

              {selectedMarker.address && (
                <p className="text-xs text-slate-500">
                  {selectedMarker.address}
                </p>
              )}

              {(selectedMarker.startTime ||
                selectedMarker.endTime) && (
                <p className="text-sm text-slate-600">
                  🕒{" "}
                  {formatTime(
                    selectedMarker.startTime,
                  ) || "미정"}
                  {" ~ "}
                  {formatTime(
                    selectedMarker.endTime,
                  ) || "미정"}
                </p>
              )}

              <p className="text-xs text-slate-500">
                📅 {selectedMarker.date}
              </p>

              {selectedMarker.memo && (
                <p className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                  {selectedMarker.memo}
                </p>
              )}

              <div className="border-t border-slate-200 pt-2 text-xs text-slate-400">
                위도:{" "}
                {selectedMarker.latitude.toFixed(5)}

                <br />

                경도:{" "}
                {selectedMarker.longitude.toFixed(5)}
              </div>
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  );
}

export default function TripMapClient({
  markers,
}: TripMapProps) {
  const validMarkers = filterMapMarkers(
    markers,
    "all",
  );

  if (validMarkers.length === 0) {
    return (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl bg-slate-100 p-6 text-center text-sm text-slate-500"
      >
        지도에 표시할 유효한 좌표가 없습니다.
      </div>
    );
  }

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div
        role="alert"
        className="flex h-[420px] items-center justify-center rounded-xl border border-amber-200 bg-amber-50 p-6 text-center"
      >
        <div>
          <p className="font-semibold text-amber-800">
            지도 API 설정이 필요합니다.
          </p>

          <p className="mt-2 text-sm text-amber-700">
            관리자에게 문의하거나
            환경 변수 설정을 확인해 주세요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      language="ko"
      region="KR"
    >
      <TripMapContent
        markers={validMarkers}
      />
    </APIProvider>
  );
}