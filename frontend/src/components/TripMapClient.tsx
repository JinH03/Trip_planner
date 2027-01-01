
"use client";

import {
  useMemo,
  useState,
} from "react";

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

import PlaceAttribution from
  "@/components/PlaceAttribution";

import {
  filterMapMarkers,
  groupMapMarkers,
  getDayColor,
  getMarkerGroupColor,
  getMarkerGroupLabel,
} from "@/utils/map";

import type {
  TripMapProps,
  TripMapMarker,
  TripMapMarkerGroup,
} from "@/types/map";


const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;


function formatTime(
  value: string | null,
): string {

  return value
    ? value.slice(0, 5)
    : "";
}


function ScheduleInfo({
  marker,
}: {
  marker: TripMapMarker;
}) {

  const startTime = formatTime(
    marker.startTime,
  );

  const endTime = formatTime(
    marker.endTime,
  );

  return (
    <article className="space-y-2 rounded-lg border border-slate-200 p-3">

      <div className="flex flex-wrap items-center gap-2">

        <span
          className="rounded-full px-2 py-1 text-xs font-semibold text-white"
          style={{
            backgroundColor: getDayColor(
              marker.dayNumber,
            ),
          }}
        >
          Day {marker.dayNumber}
        </span>

        <span className="text-xs text-slate-500">
          일정 {marker.orderNumber}
        </span>

      </div>

      <h4 className="break-words text-sm font-bold text-slate-900">
        {marker.title}
      </h4>

      <p className="break-words text-sm font-medium text-slate-700">
        {marker.placeName}
      </p>

      {marker.address && (
        <p className="break-words text-xs text-slate-600">
          {marker.address}
        </p>
      )}

      <p className="text-xs text-slate-500">
        {marker.date}
      </p>

      {(startTime || endTime) && (
        <p className="text-xs font-medium text-slate-600">

          {startTime || "미정"}

          {" ~ "}

          {endTime || "미정"}

        </p>
      )}

      {marker.memo && (
        <p className="whitespace-pre-wrap break-words rounded-md bg-slate-50 p-2 text-xs text-slate-600">
          {marker.memo}
        </p>
      )}

      <PlaceAttribution
        source={marker.source ?? "unknown"}
        attributions={marker.attributions}
        className="mt-2"
      />

    </article>
  );
}


function MarkerGroupInfo({
  group,
}: {
  group: TripMapMarkerGroup;
}) {

  const isMultiple =
    group.markers.length > 1;

  return (
    <div className="w-[260px] max-w-full space-y-3 text-slate-900">

      <div className="border-b border-slate-200 pb-3">

        <h3 className="text-base font-bold">

          {isMultiple
            ? "동일 위치의 일정"
            : "여행 일정"}

        </h3>

        <p className="mt-1 text-xs text-slate-500">

          총 {group.markers.length}개 일정

        </p>

        <div className="mt-2 flex flex-wrap gap-1">

          {group.dayNumbers.map(
            (dayNumber) => (

              <span
                key={dayNumber}
                className="rounded-full px-2 py-1 text-xs font-semibold text-white"
                style={{
                  backgroundColor:
                    getDayColor(dayNumber),
                }}
              >
                Day {dayNumber}
              </span>

            ),
          )}

        </div>

      </div>

      <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">

        {group.markers.map((marker) => (

          <ScheduleInfo
            key={marker.scheduleId}
            marker={marker}
          />

        ))}

      </div>

      <p className="border-t border-slate-200 pt-2 text-xs text-slate-500">

        위도: {group.latitude.toFixed(5)}

        {" · "}

        경도: {group.longitude.toFixed(5)}

      </p>

    </div>
  );
}


function TripMapContent({
  markers,
  selectedDay = "all",
}: TripMapProps) {

  const status = useApiLoadingStatus();

  const [
    selectedGroupId,
    setSelectedGroupId,
  ] = useState<string | null>(null);

  const groups = useMemo(
    () => groupMapMarkers(markers),
    [markers],
  );

  const selectionScopeKey = JSON.stringify([
    selectedDay,

    markers
      .map((marker) => [
        marker.scheduleId,
        marker.dayId,
        marker.latitude,
        marker.longitude,
      ])
      .sort((a, b) => a[0] - b[0]),
  ]);

  const [
    previousScopeKey,
    setPreviousScopeKey,
  ] = useState(selectionScopeKey);

  if (previousScopeKey !== selectionScopeKey) {

    setPreviousScopeKey(selectionScopeKey);

    setSelectedGroupId(null);
  }

  const selectedGroup = groups.find(
    (group) =>
      group.id === selectedGroupId,
  );

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {

    return (
      <div
        role="alert"
        className="flex h-[420px] flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center"
      >

        <p className="font-semibold text-red-700">
          Google Maps를 불러오지 못했습니다.
        </p>

        <p className="text-sm text-red-600">
          API Key와 네트워크 연결을
          확인해 주세요.
        </p>

        <button
          type="button"
          onClick={() =>
            window.location.reload()
          }
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          다시 시도
        </button>

      </div>
    );
  }

  if (
    status !== APILoadingStatus.LOADED
  ) {

    return (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50"
      >

        <div className="flex flex-col items-center gap-3">

          <div
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
          />

          <p className="text-sm text-slate-600">
            지도를 불러오는 중입니다.
          </p>

        </div>

      </div>
    );
  }

  const firstGroup = groups[0];

  if (!firstGroup) {
    return null;
  }

  return (
    <div className="space-y-3">

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">

        <p className="text-sm font-medium text-slate-700">

          지도 일정 {markers.length}개

        </p>

        <p className="text-xs text-slate-500">

          지도 마커 {groups.length}개

        </p>

      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200">

        <Map
          style={{
            width: "100%",
            height: "420px",
          }}
          defaultCenter={{
            lat: firstGroup.latitude,
            lng: firstGroup.longitude,
          }}
          defaultZoom={13}
          gestureHandling="cooperative"
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={true}
          zoomControl={true}
          onClick={() =>
            setSelectedGroupId(null)
          }
        >

          <MapBoundsController
            markers={markers}
          />

          {groups.map((group) => {

            const isMultiple =
              group.markers.length > 1;

            const isSelected =
              selectedGroupId === group.id;

            const markerTitle = isMultiple
              ? `동일 위치 일정 ${group.markers.length}개`
              : group.markers[0].title;

            return (
              <Marker
                key={group.id}
                position={{
                  lat: group.latitude,
                  lng: group.longitude,
                }}
                title={markerTitle}
                zIndex={
                  isSelected
                    ? 1000
                    : isMultiple
                      ? 100
                      : 1
                }
                icon={{
                  path:
                    google.maps.SymbolPath.CIRCLE,

                  scale: isMultiple
                    ? 22
                    : 17,

                  fillColor:
                    getMarkerGroupColor(group),

                  fillOpacity: 1,

                  strokeColor: "#ffffff",

                  strokeWeight:
                    isSelected ? 4 : 3,
                }}
                label={{
                  text:
                    getMarkerGroupLabel(group),

                  color: "#ffffff",

                  fontSize: isMultiple
                    ? "14px"
                    : "12px",

                  fontWeight: "bold",
                }}
                onClick={() => {

                  setSelectedGroupId(
                    (previous) =>
                      previous === group.id
                        ? null
                        : group.id,
                  );

                }}
              />
            );
          })}

          {selectedGroup && (

            <InfoWindow
              position={{
                lat: selectedGroup.latitude,
                lng: selectedGroup.longitude,
              }}
              onCloseClick={() =>
                setSelectedGroupId(null)
              }
            >

              <MarkerGroupInfo
                group={selectedGroup}
              />

            </InfoWindow>

          )}

        </Map>

      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">

        <div className="flex items-center gap-2">

          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 rounded-full bg-blue-600"
          />

          <span>
            개별 마커: 일정 순서
          </span>

        </div>

        <div className="flex items-center gap-2">

          <span
            aria-hidden="true"
            className="inline-block h-5 w-5 rounded-full bg-slate-700"
          />

          <span>
            큰 마커: 동일 위치 일정 수
          </span>

        </div>

      </div>

    </div>
  );
}


export default function TripMapClient({
  markers,
  selectedDay = "all",
}: TripMapProps) {

  const validMarkers = useMemo(
    () => filterMapMarkers(markers),
    [markers],
  );

  if (validMarkers.length === 0) {

    return (
      <div
        role="status"
        className="flex h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 text-center"
      >

        <p className="text-sm text-slate-500">
          지도에 표시할 수 있는
          장소가 없습니다.
        </p>

      </div>
    );
  }

  if (!GOOGLE_MAPS_API_KEY) {

    return (
      <div
        role="alert"
        className="flex h-[420px] flex-col items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-6 text-center"
      >

        <p className="font-semibold text-amber-800">
          Google Maps API Key가
          설정되지 않았습니다.
        </p>

        <p className="text-sm text-amber-700">
          환경변수를 확인해 주세요.
        </p>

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
        selectedDay={selectedDay}
      />

    </APIProvider>
  );
}
