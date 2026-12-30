"use client";

import { useEffect, useRef } from "react";

import { useMap } from "@vis.gl/react-google-maps";

import type {
  TripMapProps,
} from "@/types/map";

export default function MapBoundsController({
  markers,
}: TripMapProps) {
  const map = useMap();

  const previousSignature =
    useRef<string | null>(null);

  const previousMap =
    useRef<google.maps.Map | null>(null);

  useEffect(() => {
    if (!map) {
      return;
    }

    if (previousMap.current !== map) {
      previousMap.current = map;
      previousSignature.current = null;
    }

    if (markers.length === 0) {
      previousSignature.current = null;
      return;
    }

    const signature = markers
      .map(
        (marker) =>
          `${marker.scheduleId}:${marker.latitude}:${marker.longitude}`,
      )
      .sort()
      .join("|");

    if (
      previousSignature.current === signature
    ) {
      return;
    }

    const bounds =
      new google.maps.LatLngBounds();

    markers.forEach((marker) => {
      bounds.extend({
        lat: marker.latitude,
        lng: marker.longitude,
      });
    });

    if (bounds.isEmpty()) {
      return;
    }

    previousSignature.current = signature;

    const firstMarker = markers[0];

    const samePosition = markers.every(
      (marker) =>
        marker.latitude ===
          firstMarker.latitude &&
        marker.longitude ===
          firstMarker.longitude,
    );

    if (samePosition) {
      map.setCenter({
        lat: firstMarker.latitude,
        lng: firstMarker.longitude,
      });

      map.setZoom(15);

      return;
    }

    const listener =
      google.maps.event.addListenerOnce(
        map,
        "idle",
        () => {
          const zoom = map.getZoom();

          if (
            zoom !== undefined &&
            zoom > 16
          ) {
            map.setZoom(16);
          }
        },
      );

    map.fitBounds(bounds, 40);

    return () => {
      listener.remove();
    };
  }, [map, markers]);

  return null;
}