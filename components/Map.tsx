"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import type { ChargingStation, PlanLeg } from "@/lib/types";

interface OriginMarker {
  latitude: number;
  longitude: number;
  name: string;
}

interface MapProps {
  stations?: ChargingStation[];
  routeGeometry?: GeoJSON.LineString | null;
  legs?: PlanLeg[];
  reachabilityGeometry?: GeoJSON.FeatureCollection | null;
  reachableStationIds?: number[];
  originMarker?: OriginMarker | null;
  highlightedStationId?: number | null;
  className?: string;
  fitToRoute?: boolean;
  fitToReachability?: boolean;
}

export default function Map({
  stations = [],
  routeGeometry = null,
  legs = [],
  reachabilityGeometry = null,
  reachableStationIds = [],
  originMarker = null,
  highlightedStationId = null,
  className = "",
  fitToRoute = false,
  fitToReachability = false,
}: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [-96, 32],
      zoom: 4.5,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) {
      const current = mapRef.current;
      if (!current) return;
      const onLoad = () => updateLayers(current);
      current.once("load", onLoad);
      return () => {
        current.off("load", onLoad);
      };
    }
    updateLayers(map);
  }, [
    stations,
    routeGeometry,
    legs,
    reachabilityGeometry,
    reachableStationIds,
    originMarker,
    highlightedStationId,
    fitToRoute,
    fitToReachability,
  ]);

  function updateLayers(map: maplibregl.Map) {
    const reachableSet = new Set(reachableStationIds);

    const stationFeatures = stations.map((station) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [station.longitude, station.latitude],
      },
      properties: {
        id: station.id,
        name: station.name,
        city: station.city,
        state: station.state,
        stalls: station.stallCount,
        power: station.powerKw,
        highlighted: station.id === highlightedStationId,
        reachable:
          reachableSet.size > 0 ? reachableSet.has(station.id) : true,
      },
    }));

    const stopFeatures = legs
      .filter((leg) => leg.station)
      .map((leg, index) => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [leg.to.longitude, leg.to.latitude],
        },
        properties: {
          order: index + 1,
          name: leg.station!.name,
        },
      }));

    const originFeature = originMarker
      ? {
          type: "Feature" as const,
          geometry: {
            type: "Point" as const,
            coordinates: [originMarker.longitude, originMarker.latitude],
          },
          properties: { name: originMarker.name },
        }
      : null;

    upsertSource(map, "reachability", {
      type: "geojson",
      data: reachabilityGeometry ?? {
        type: "FeatureCollection",
        features: [],
      },
    });

    upsertSource(map, "stations", {
      type: "geojson",
      data: { type: "FeatureCollection", features: stationFeatures },
    });

    upsertSource(map, "route-stops", {
      type: "geojson",
      data: { type: "FeatureCollection", features: stopFeatures },
    });

    upsertSource(map, "route-line", {
      type: "geojson",
      data: routeGeometry
        ? { type: "Feature", geometry: routeGeometry, properties: {} }
        : { type: "FeatureCollection", features: [] },
    });

    upsertSource(map, "origin-marker", {
      type: "geojson",
      data: originFeature
        ? { type: "FeatureCollection", features: [originFeature] }
        : { type: "FeatureCollection", features: [] },
    });

    upsertLayer(map, "reachability-fill-layer", {
      id: "reachability-fill-layer",
      type: "fill",
      source: "reachability",
      paint: {
        "fill-color": [
          "case",
          ["get", "isOrigin"],
          "#4ade80",
          "#fbbf24",
        ],
        "fill-opacity": 0.22,
      },
    });

    upsertLayer(map, "reachability-outline-layer", {
      id: "reachability-outline-layer",
      type: "line",
      source: "reachability",
      paint: {
        "line-color": [
          "case",
          ["get", "isOrigin"],
          "#16a34a",
          "#d97706",
        ],
        "line-width": 1.5,
        "line-opacity": 0.5,
      },
    });

    upsertLayer(map, "route-line-layer", {
      id: "route-line-layer",
      type: "line",
      source: "route-line",
      paint: {
        "line-color": "#c45c00",
        "line-width": 4,
        "line-opacity": 0.85,
      },
    });

    upsertLayer(map, "stations-layer", {
      id: "stations-layer",
      type: "circle",
      source: "stations",
      paint: {
        "circle-radius": [
          "case",
          ["get", "highlighted"],
          10,
          ["get", "reachable"],
          7,
          4,
        ],
        "circle-color": [
          "case",
          ["get", "highlighted"],
          "#f5b800",
          ["get", "reachable"],
          "#e8a317",
          "#d6d3d1",
        ],
        "circle-stroke-color": "#5c3d1e",
        "circle-stroke-width": 2,
        "circle-opacity": [
          "case",
          ["get", "reachable"],
          1,
          0.35,
        ],
      },
    });

    upsertLayer(map, "origin-marker-layer", {
      id: "origin-marker-layer",
      type: "circle",
      source: "origin-marker",
      paint: {
        "circle-radius": 9,
        "circle-color": "#22c55e",
        "circle-stroke-color": "#14532d",
        "circle-stroke-width": 3,
      },
    });

    upsertLayer(map, "route-stops-layer", {
      id: "route-stops-layer",
      type: "symbol",
      source: "route-stops",
      layout: {
        "text-field": ["to-string", ["get", "order"]],
        "text-size": 12,
        "text-font": ["Open Sans Bold"],
      },
      paint: {
        "text-color": "#ffffff",
      },
    });

    if (fitToReachability && reachabilityGeometry?.features.length) {
      const bounds = new maplibregl.LngLatBounds();
      for (const feature of reachabilityGeometry.features) {
        if (feature.geometry.type !== "Polygon") continue;
        for (const ring of feature.geometry.coordinates) {
          for (const coord of ring) {
            bounds.extend(coord as [number, number]);
          }
        }
      }
      if (originMarker) {
        bounds.extend([originMarker.longitude, originMarker.latitude]);
      }
      map.fitBounds(bounds, { padding: 60, maxZoom: 8 });
    } else if (fitToRoute && routeGeometry?.coordinates?.length) {
      const bounds = new maplibregl.LngLatBounds();
      for (const coord of routeGeometry.coordinates) {
        bounds.extend(coord as [number, number]);
      }
      map.fitBounds(bounds, { padding: 60, maxZoom: 8 });
    } else if (stations.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      for (const station of stations) {
        bounds.extend([station.longitude, station.latitude]);
      }
      map.fitBounds(bounds, { padding: 60, maxZoom: 6 });
    }
  }

  return (
    <div
      ref={containerRef}
      className={`h-full min-h-[320px] w-full rounded-xl border border-amber-200/60 ${className}`}
    />
  );
}

function upsertSource(
  map: maplibregl.Map,
  id: string,
  source: maplibregl.SourceSpecification,
) {
  if (map.getSource(id)) {
    (map.getSource(id) as maplibregl.GeoJSONSource).setData(
      (source as maplibregl.GeoJSONSourceSpecification).data,
    );
  } else {
    map.addSource(id, source);
  }
}

function upsertLayer(
  map: maplibregl.Map,
  id: string,
  layer: maplibregl.LayerSpecification,
) {
  if (!map.getLayer(id)) {
    map.addLayer(layer);
  }
}