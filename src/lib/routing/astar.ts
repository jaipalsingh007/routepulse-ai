import type {
  RoadDisruptionRecord,
  RouteSegmentDetail,
  VehicleRecord,
} from "@/lib/types";
import {
  BENGALURU_NODES,
  BENGALURU_SEGMENTS,
  type RoadNode,
  type RoadSegment,
} from "./bengaluru-graph";
import { estimateFuelAndEmissions } from "./fuel";

export interface RoutingWeights {
  timeWeight: number;
  fuelWeight: number;
  riskWeight: number;
  useDijkstra?: boolean;
}

export interface ShortestPathResult {
  distanceKm: number;
  durationMin: number;
  trafficFactor: number;
  coordinates: [number, number][];
  segmentDetails: RouteSegmentDetail[];
  avoidedClosures: string[];
  reachable: boolean;
}

const NODE_MAP = new Map<string, RoadNode>(
  BENGALURU_NODES.map((node) => [node.id, node])
);

const ADJACENCY = new Map<string, Array<{ to: string; segment: RoadSegment }>>();
for (const node of BENGALURU_NODES) {
  ADJACENCY.set(node.id, []);
}
for (const segment of BENGALURU_SEGMENTS) {
  ADJACENCY.get(segment.from)?.push({ to: segment.to, segment });
  ADJACENCY.get(segment.to)?.push({ to: segment.from, segment });
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestRoadNode(lat: number, lng: number): {
  node: RoadNode;
  snapDistanceKm: number;
} {
  let bestNode = BENGALURU_NODES[0];
  let bestDist = Infinity;

  for (const node of BENGALURU_NODES) {
    const dist = haversineKm(lat, lng, node.lat, node.lng);
    if (dist < bestDist) {
      bestDist = dist;
      bestNode = node;
    }
  }

  // Last-mile road curvature factor (~1.22x straight-line distance)
  return {
    node: bestNode,
    snapDistanceKm: Number((bestDist * 1.22).toFixed(2)),
  };
}

function buildDisruptionMap(
  disruptions: RoadDisruptionRecord[]
): Map<string, RoadDisruptionRecord> {
  const map = new Map<string, RoadDisruptionRecord>();
  for (const d of disruptions) {
    if (d.active) {
      map.set(d.segmentId, d);
    }
  }
  return map;
}

/**
 * Runs A* (or Dijkstra when weights.useDijkstra is true) between two lat/lng points
 * across the Bengaluru arterial road graph, dynamically respecting active road closures
 * and congestion multipliers.
 */
export function findShortestRoadPath(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  vehicle: Pick<
    VehicleRecord,
    "type" | "fuelType" | "mileageKmPerUnit" | "costPerUnitInr" | "co2KgPerUnit"
  >,
  disruptions: RoadDisruptionRecord[],
  weights: RoutingWeights
): ShortestPathResult {
  const startSnap = findNearestRoadNode(fromLat, fromLng);
  const endSnap = findNearestRoadNode(toLat, toLng);
  const startId = startSnap.node.id;
  const endId = endSnap.node.id;

  const disruptionMap = buildDisruptionMap(disruptions);
  const avoidedClosures = new Set<string>();

  if (startId === endId) {
    const directKm = Math.max(0.4, Number((haversineKm(fromLat, fromLng, toLat, toLng) * 1.25).toFixed(2)));
    const avgSpeed = vehicle.type === "BIKE" ? 28 : 24;
    const durationMin = Math.max(2, Math.round((directKm / avgSpeed) * 60));
    return {
      distanceKm: directKm,
      durationMin,
      trafficFactor: 1.15,
      coordinates: [
        [fromLng, fromLat],
        [toLng, toLat],
      ],
      segmentDetails: [],
      avoidedClosures: [],
      reachable: true,
    };
  }

  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const cameFrom = new Map<string, { prevNodeId: string; segment: RoadSegment }>();
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();

  for (const node of BENGALURU_NODES) {
    gScore.set(node.id, Infinity);
    fScore.set(node.id, Infinity);
  }
  gScore.set(startId, 0);

  const estimateHeuristic = (nodeId: string): number => {
    if (weights.useDijkstra) return 0;
    const node = NODE_MAP.get(nodeId);
    const target = NODE_MAP.get(endId);
    if (!node || !target) return 0;
    const distKm = haversineKm(node.lat, node.lng, target.lat, target.lng);
    const minMinutes = (distKm / 65) * 60;
    const minFuel = estimateFuelAndEmissions(vehicle, distKm, 1.0).fuelCostInr;
    return weights.timeWeight * minMinutes + weights.fuelWeight * minFuel;
  };

  fScore.set(startId, estimateHeuristic(startId));

  const edgeMetric = (segment: RoadSegment) => {
    const disruption = disruptionMap.get(segment.id);
    if (disruption?.severity === "CLOSED") {
      avoidedClosures.add(disruption.label);
      return null;
    }

    const bikeLaneAdvantage = vehicle.type === "BIKE" ? 0.85 : 1.0;
    const truckPenalty = vehicle.type === "LIGHT_TRUCK" ? 1.14 : 1.0;
    const trafficMultiplier =
      segment.baseCongestion *
      (disruption ? disruption.multiplier : 1.0) *
      bikeLaneAdvantage *
      truckPenalty;

    const effectiveSpeed = Math.max(8, segment.speedLimitKmh / trafficMultiplier);
    const durationMin = (segment.distanceKm / effectiveSpeed) * 60;
    const fuel = estimateFuelAndEmissions(vehicle, segment.distanceKm, trafficMultiplier);
    const riskPenalty = Math.max(0, trafficMultiplier - 1.2) * 8;

    const cost =
      weights.timeWeight * durationMin +
      weights.fuelWeight * fuel.fuelCostInr +
      weights.riskWeight * riskPenalty;

    return {
      cost,
      durationMin,
      trafficMultiplier,
      disrupted: Boolean(disruption),
    };
  };

  while (openSet.size > 0) {
    let current = "";
    let lowestF = Infinity;
    for (const candidate of openSet) {
      const f = fScore.get(candidate) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = candidate;
      }
    }

    if (!current || lowestF === Infinity) break;
    if (current === endId) {
      // Reconstruct path
      const pathNodes: string[] = [current];
      const segments: RouteSegmentDetail[] = [];
      let cursor = current;
      while (cameFrom.has(cursor)) {
        const prev = cameFrom.get(cursor)!;
        const fromNode = NODE_MAP.get(prev.prevNodeId)!;
        const toNode = NODE_MAP.get(cursor)!;
        const info = edgeMetric(prev.segment)!;
        segments.unshift({
          segmentId: prev.segment.id,
          name: prev.segment.name,
          fromNodeId: prev.prevNodeId,
          toNodeId: cursor,
          distanceKm: prev.segment.distanceKm,
          durationMin: Number(info.durationMin.toFixed(1)),
          trafficFactor: Number(info.trafficMultiplier.toFixed(2)),
          disrupted: info.disrupted,
          closed: false,
          coordinates: [
            [fromNode.lng, fromNode.lat],
            [toNode.lng, toNode.lat],
          ],
        });
        pathNodes.unshift(prev.prevNodeId);
        cursor = prev.prevNodeId;
      }

      const graphDistKm = segments.reduce((sum, s) => sum + s.distanceKm, 0);
      const graphDurationMin = segments.reduce((sum, s) => sum + s.durationMin, 0);
      const weightedTraffic =
        segments.length > 0
          ? segments.reduce((sum, s) => sum + s.trafficFactor * s.distanceKm, 0) /
            Math.max(0.1, graphDistKm)
          : 1.15;

      const accessDistKm = startSnap.snapDistanceKm + endSnap.snapDistanceKm;
      const accessDurationMin = (accessDistKm / 26) * 60;

      const coordinates: [number, number][] = [
        [fromLng, fromLat],
        ...pathNodes.map((nid) => {
          const n = NODE_MAP.get(nid)!;
          return [n.lng, n.lat] as [number, number];
        }),
        [toLng, toLat],
      ];

      return {
        distanceKm: Number((graphDistKm + accessDistKm).toFixed(2)),
        durationMin: Math.max(2, Math.round(graphDurationMin + accessDurationMin)),
        trafficFactor: Number(weightedTraffic.toFixed(2)),
        coordinates,
        segmentDetails: segments,
        avoidedClosures: Array.from(avoidedClosures),
        reachable: true,
      };
    }

    openSet.delete(current);
    closedSet.add(current);

    const neighbors = ADJACENCY.get(current) ?? [];
    for (const { to, segment } of neighbors) {
      if (closedSet.has(to)) continue;
      const edge = edgeMetric(segment);
      if (!edge) continue; // road closed

      const tentativeG = (gScore.get(current) ?? Infinity) + edge.cost;
      if (tentativeG < (gScore.get(to) ?? Infinity)) {
        cameFrom.set(to, { prevNodeId: current, segment });
        gScore.set(to, tentativeG);
        fScore.set(to, tentativeG + estimateHeuristic(to));
        openSet.add(to);
      }
    }
  }

  // Fallback if road closures completely isolate a node
  const fallbackDist = Number(
    Math.max(0.8, haversineKm(fromLat, fromLng, toLat, toLng) * 1.45).toFixed(2)
  );
  return {
    distanceKm: fallbackDist,
    durationMin: Math.max(5, Math.round((fallbackDist / 18) * 60)),
    trafficFactor: 1.9,
    coordinates: [
      [fromLng, fromLat],
      [toLng, toLat],
    ],
    segmentDetails: [],
    avoidedClosures: Array.from(avoidedClosures),
    reachable: false,
  };
}
