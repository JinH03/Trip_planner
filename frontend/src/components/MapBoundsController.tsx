
"use client";

import {
  useEffect,
  useMemo,
} from "react";

import {
  useMap,
} from "@vis.gl/react-google-maps";

import {
  groupMapMarkers,
} from "@/utils/map";

import type {
  TripMapMarker,
} from "@/types/map";


interface MapBoundsControllerProps {
  markers: TripMapMarker[];
}


const MAX_AUTO_ZOOM = 16;

const SINGLE_POSITION_ZOOM = 15;

const BOUNDS_PADDING = 40;


export default function MapBoundsController({
  markers,
}: MapBoundsControllerProps) {

  const map = useMap();

  const coordinateSignature = useMemo(
    () => JSON.stringify(
      groupMapMarkers(markers)
        .map((group) => [
          group.latitude,
          group.longitude,
        ])
        .sort(
          (a, b) =>
            a[0] - b[0] ||
            a[1] - b[1],
        ),
    ),
    [markers],
  );

  useEffect(() => {

    if (!map) {
      return;
    }

    const coordinates = JSON.parse(
      coordinateSignature,
    ) as [number, number][];

    if (coordinates.length === 0) {
      return;
    }

    if (coordinates.length === 1) {

      const [latitude, longitude] =
        coordinates[0];

      map.setCenter({
        lat: latitude,
        lng: longitude,
      });

      map.setZoom(
        SINGLE_POSITION_ZOOM,
      );

      return;
    }

    const bounds =
      new google.maps.LatLngBounds();

    for (
      const [latitude, longitude]
      of coordinates
    ) {

      bounds.extend({
        lat: latitude,
        lng: longitude,
      });
    }

    const listener =
      google.maps.event.addListenerOnce(
        map,
        "idle",
        () => {

          const zoom = map.getZoom();

          if (
            typeof zoom === "number" &&
            zoom > MAX_AUTO_ZOOM
          ) {

            map.setZoom(
              MAX_AUTO_ZOOM,
            );
          }
        },
      );

    map.fitBounds(
      bounds,
      BOUNDS_PADDING,
    );

    return () => {
      listener.remove();
    };

  }, [map, coordinateSignature]);

  return null;
}
