"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type {
  RoadDisruptionRecord,
  VehicleRoutePlan,
} from "@/lib/types";
import {
  BENGALURU_DEPOT,
  BENGALURU_NODES,
  BENGALURU_SEGMENTS,
} from "@/lib/routing/bengaluru-graph";

export interface RouteMapClientProps {
  routes: VehicleRoutePlan[];
  disruptions: RoadDisruptionRecord[];
  selectedRouteId?: string | null;
  heightClass?: string;
  onSegmentClick?: (segmentId: string, segmentName: string) => void;
}

const ROUTE_COLORS = ["#10b981", "#06b6d4", "#f59e0b", "#a855f7", "#ec4899"];

const NODE_LOOKUP = new Map(BENGALURU_NODES.map((n) => [n.id, n]));

export default function RouteMapClient({
  routes,
  disruptions,
  selectedRouteId,
  heightClass = "h-[430px]",
  onSegmentClick,
}: RouteMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const providerLabel = useMemo(() => {
    if (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
      return "Google Maps / Hybrid Vector + A* Graph";
    }
    if (process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
      return "Mapbox GL / Hybrid Vector + A* Graph";
    }
    return "MapLibre OSM + Bengaluru A* Road Graph";
  }, []);

  const networkGeoJson = useMemo(() => {
    const activeMap = new Map(
      disruptions.filter((d) => d.active).map((d) => [d.segmentId, d])
    );

    const features = BENGALURU_SEGMENTS.map((seg) => {
      const from = NODE_LOOKUP.get(seg.from);
      const to = NODE_LOOKUP.get(seg.to);
      if (!from || !to) return null;
      const dis = activeMap.get(seg.id);
      const state = dis
        ? dis.severity === "CLOSED"
          ? "CLOSED"
          : "DISRUPTED"
        : seg.baseCongestion >= 1.45
        ? "MODERATE"
        : "CLEAR";

      return {
        type: "Feature" as const,
        properties: {
          segmentId: seg.id,
          name: seg.name,
          state,
        },
        geometry: {
          type: "LineString" as const,
          coordinates: [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ],
        },
      };
    }).filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      type: "FeatureCollection" as const,
      features,
    };
  }, [disruptions]);

  const routesGeoJson = useMemo(() => {
    const features = routes
      .filter((r) => !selectedRouteId || r.id === selectedRouteId)
      .map((route, idx) => ({
        type: "Feature" as const,
        properties: {
          routeId: route.id,
          vehicleCode: route.vehicleCode,
          color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
        },
        geometry: {
          type: "LineString" as const,
          coordinates: route.geometry,
        },
      }));

    return {
      type: "FeatureCollection" as const,
      features,
    };
  }, [routes, selectedRouteId]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    const styleUrl = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/dark-v11?access_token=${mapboxToken}`
      : {
          version: 8 as const,
          sources: {
            "carto-dark": {
              type: "raster" as const,
              tiles: [
                "https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
              ],
              tileSize: 256,
              attribution: "&copy; OpenStreetMap &copy; CARTO",
            },
          },
          layers: [
            {
              id: "carto-dark-layer",
              type: "raster" as const,
              source: "carto-dark",
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        };

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: [BENGALURU_DEPOT.lng, BENGALURU_DEPOT.lat],
      zoom: 11.1,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", () => {
      map.addSource("road-network", {
        type: "geojson",
        data: networkGeoJson,
      });

      map.addLayer({
        id: "road-network-base",
        type: "line",
        source: "road-network",
        paint: {
          "line-width": [
            "match",
            ["get", "state"],
            "CLOSED",
            4.5,
            "DISRUPTED",
            4,
            2,
          ],
          "line-color": [
            "match",
            ["get", "state"],
            "CLOSED",
            "#ef4444",
            "DISRUPTED",
            "#f97316",
            "MODERATE",
            "#eab308",
            "#334155",
          ],
          "line-opacity": [
            "match",
            ["get", "state"],
            "CLOSED",
            0.95,
            "DISRUPTED",
            0.9,
            0.65,
          ],
        },
      });

      map.addSource("planned-routes", {
        type: "geojson",
        data: routesGeoJson,
      });

      map.addLayer({
        id: "planned-routes-glow",
        type: "line",
        source: "planned-routes",
        paint: {
          "line-width": 7,
          "line-color": ["get", "color"],
          "line-opacity": 0.25,
        },
      });

      map.addLayer({
        id: "planned-routes-line",
        type: "line",
        source: "planned-routes",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-width": 3.5,
          "line-color": ["get", "color"],
          "line-opacity": 0.95,
        },
      });

      if (onSegmentClick) {
        map.on("mouseenter", "road-network-base", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "road-network-base", () => {
          map.getCanvas().style.cursor = "";
        });
        map.on("click", "road-network-base", (e: maplibregl.MapLayerMouseEvent) => {
          const feat = e.features?.[0];
          const segId = feat?.properties?.segmentId;
          const segName = feat?.properties?.name;
          if (segId && segName) {
            onSegmentClick(String(segId), String(segName));
          }
        });
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // Initialize map once; GeoJSON sources & markers update via effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const netSource = map.getSource("road-network") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (netSource) netSource.setData(networkGeoJson);

    const routeSource = map.getSource("planned-routes") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (routeSource) routeSource.setData(routesGeoJson);
  }, [networkGeoJson, routesGeoJson]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Depot marker
    const depotEl = document.createElement("div");
    depotEl.className =
      "w-8 h-8 rounded-full bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center border-2 border-white shadow-lg";
    depotEl.textContent = "HUB";

    const depotMarker = new maplibregl.Marker({ element: depotEl })
      .setLngLat([BENGALURU_DEPOT.lng, BENGALURU_DEPOT.lat])
      .setPopup(
        new maplibregl.Popup({ offset: 16 }).setHTML(
          `<div class="text-xs"><div class="font-semibold text-emerald-400">Depot Hub</div><div>${BENGALURU_DEPOT.name}</div></div>`
        )
      )
      .addTo(map);
    markersRef.current.push(depotMarker);

    const visibleRoutes = routes.filter(
      (r) => !selectedRouteId || r.id === selectedRouteId
    );

    visibleRoutes.forEach((route, rIdx) => {
      const color = ROUTE_COLORS[rIdx % ROUTE_COLORS.length];
      route.stops.forEach((stop) => {
        const el = document.createElement("div");
        el.style.backgroundColor =
          stop.priority === "URGENT" ? "#ef4444" : color;
        el.className =
          "w-6 h-6 rounded-full text-white font-bold text-[11px] flex items-center justify-center border-2 border-slate-950 shadow-md cursor-pointer";
        el.textContent = String(stop.sequenceOrder);

        const popupHtml = `
          <div class="text-xs space-y-1">
            <div class="font-semibold text-white">${stop.customerName} (${stop.trackingCode})</div>
            <div class="text-slate-300">${stop.address}, ${stop.area}</div>
            <div class="flex items-center gap-2 text-[11px]">
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">ETA ${stop.etaMinutes}m</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">${stop.priority}</span>
              <span class="text-slate-400">${stop.weightKg} kg</span>
            </div>
            <div class="text-slate-400">Vehicle: ${route.vehicleCode}</div>
          </div>
        `;

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([stop.lng, stop.lat])
          .setPopup(new maplibregl.Popup({ offset: 14 }).setHTML(popupHtml))
          .addTo(map);
        markersRef.current.push(marker);
      });
    });
  }, [routes, selectedRouteId]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-800 bg-slate-950`}>
      <div ref={containerRef} className="w-full h-full" />

      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-950/85 backdrop-blur border border-slate-700 text-slate-200">
          {providerLabel}
        </span>
        {onSegmentClick ? (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/20 backdrop-blur border border-amber-500/40 text-amber-200">
            Tip: Click any road corridor to toggle disruption
          </span>
        ) : null}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-950/85 backdrop-blur border border-slate-800 text-xs text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Active Route
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Congested
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Closed / Urgent
        </span>
      </div>
    </div>
  );
}
