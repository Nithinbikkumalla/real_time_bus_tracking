import { useEffect, useState } from 'react';
import {
  SIM_MINUTES_PER_TICK,
  STOP_DWELL_MINUTES,
  clamp,
  getCrowdLevel,
  getRoutePosition,
  getRouteSegmentMinutes,
  interpolateLocation,
} from '../lib/simulation';
import { Bus, BusSeed, BusStatus, Route } from '../types';

interface SimulationBusState extends BusSeed {
  dwellMinutesRemaining: number;
  trafficFactor: number;
}

function calculateHeading(fromLat: number, fromLng: number, toLat: number, toLng: number) {
  const dy = toLat - fromLat;
  const dx = Math.cos((Math.PI / 180) * fromLat) * (toLng - fromLng);
  return ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
}

function getSegmentMinutes(routeSegments: Record<string, number[]>, routeId: string, fromStopIndex: number, toStopIndex: number) {
  const segmentIndex = Math.min(fromStopIndex, toStopIndex);
  return routeSegments[routeId]?.[segmentIndex] ?? 1.5;
}

function buildEtaByStop(route: Route, state: SimulationBusState, routeSegments: Record<string, number[]>) {
  const etaByStopId: Record<string, number> = {};
  let accumulatedMinutes = 0;
  let fromStopIndex = state.fromStopIndex;
  let toStopIndex = state.toStopIndex;
  let progress = state.progress;
  let dwellMinutesRemaining = state.dwellMinutesRemaining;
  let direction: 1 | -1 = toStopIndex > fromStopIndex ? 1 : -1;

  etaByStopId[route.stops[fromStopIndex].id] = 0;

  for (let step = 0; step < route.stops.length * 4; step += 1) {
    if (dwellMinutesRemaining > 0) {
      accumulatedMinutes += dwellMinutesRemaining;
      dwellMinutesRemaining = 0;
    }

    const segmentMinutes = getSegmentMinutes(routeSegments, route.id, fromStopIndex, toStopIndex);
    accumulatedMinutes += Math.max(0, 1 - progress) * segmentMinutes;

    const arrivedStop = route.stops[toStopIndex];
    if (!(arrivedStop.id in etaByStopId)) {
      etaByStopId[arrivedStop.id] = accumulatedMinutes;
    }

    if (Object.keys(etaByStopId).length === route.stops.length) {
      break;
    }

    fromStopIndex = toStopIndex;

    if (fromStopIndex === route.stops.length - 1) {
      direction = -1;
    } else if (fromStopIndex === 0) {
      direction = 1;
    }

    toStopIndex = fromStopIndex + direction;
    progress = 0;
    dwellMinutesRemaining = STOP_DWELL_MINUTES;
  }

  return etaByStopId;
}

function getTravelStatus(occupancyPercent: number, dwellMinutesRemaining: number): BusStatus {
  if (dwellMinutesRemaining > 0) {
    return 'boarding';
  }

  if (occupancyPercent > 84 && Math.random() > 0.5) {
    return 'delayed';
  }

  return Math.random() > 0.94 ? 'delayed' : 'on-time';
}

function updateOccupancy(route: Route, stopIndex: number, currentPercent: number) {
  const centerIndex = (route.stops.length - 1) / 2;
  const commuterBias = stopIndex <= centerIndex ? 7 : -4;
  const randomSwing = Math.round(Math.random() * 18 - 9);
  return clamp(currentPercent + commuterBias + randomSwing, 12, 98);
}

function advanceState(state: SimulationBusState, routeLookup: Record<string, Route>, routeSegments: Record<string, number[]>) {
  const route = routeLookup[state.routeId];
  if (!route || route.stops.length < 2) return state;

  let fromStopIndex = Math.min(state.fromStopIndex, route.stops.length - 1);
  let toStopIndex = Math.min(state.toStopIndex, route.stops.length - 1);
  if (fromStopIndex === toStopIndex) {
    toStopIndex = fromStopIndex === 0 ? 1 : fromStopIndex - 1;
  }

  let progress = state.progress;
  let dwellMinutesRemaining = state.dwellMinutesRemaining;
  let occupancyPercent = state.occupancyPercent;
  let speedKph = state.speedKph;
  let direction: 1 | -1 = toStopIndex > fromStopIndex ? 1 : -1;
  let remainingSimMinutes = SIM_MINUTES_PER_TICK;

  while (remainingSimMinutes > 0) {
    if (dwellMinutesRemaining > 0) {
      const dwellChunk = Math.min(dwellMinutesRemaining, remainingSimMinutes);
      dwellMinutesRemaining -= dwellChunk;
      remainingSimMinutes -= dwellChunk;
      continue;
    }

    const trafficFactor = state.trafficFactor || 1.0;
    const segmentMinutes = getSegmentMinutes(routeSegments, route.id, fromStopIndex, toStopIndex) * trafficFactor;
    const minutesToArrival = Math.max(0, 1 - progress) * segmentMinutes;

    if (remainingSimMinutes < minutesToArrival) {
      progress += remainingSimMinutes / segmentMinutes;
      remainingSimMinutes = 0;
      break;
    }

    remainingSimMinutes -= minutesToArrival;
    fromStopIndex = toStopIndex;
    progress = 0;
    occupancyPercent = updateOccupancy(route, fromStopIndex, occupancyPercent);
    speedKph = clamp((speedKph + Math.random() * 2 - 1) / trafficFactor, 12, 45);

    if (fromStopIndex === route.stops.length - 1) {
      direction = -1;
    } else if (fromStopIndex === 0) {
      direction = 1;
    }

    toStopIndex = fromStopIndex + direction;
    dwellMinutesRemaining = STOP_DWELL_MINUTES;
    state.trafficFactor = clamp(1.0 + Math.random() * 0.8 - 0.2, 0.8, 1.8);
  }

  return {
    ...state,
    fromStopIndex,
    toStopIndex,
    progress,
    dwellMinutesRemaining,
    occupancyPercent,
    speedKph,
    status: getTravelStatus(occupancyPercent, dwellMinutesRemaining),
  };
}

function toPublicBus(state: SimulationBusState, routeLookup: Record<string, Route>, routeSegments: Record<string, number[]>): Bus | null {
  const route = routeLookup[state.routeId];
  if (!route || route.stops.length < 2) return null;

  const fromIndex = Math.min(state.fromStopIndex, route.stops.length - 1);
  const toIndex = Math.min(state.toStopIndex, route.stops.length - 1);

  const fromStop = route.stops[fromIndex];
  const nextStop = route.stops[toIndex];
  const location = interpolateLocation(fromStop.location, nextStop.location, state.progress);
  const heading = calculateHeading(
    fromStop.location.lat,
    fromStop.location.lng,
    nextStop.location.lat,
    nextStop.location.lng,
  );
  const etaByStopId = buildEtaByStop(route, { ...state, fromStopIndex: fromIndex, toStopIndex: toIndex }, routeSegments);

  return {
    id: state.id,
    label: state.label,
    routeId: state.routeId,
    location,
    heading,
    currentStopId: fromStop.id,
    nextStopId: nextStop.id,
    status: state.status,
    lastUpdated: new Date(),
    occupancyPercent: state.occupancyPercent,
    crowdLevel: getCrowdLevel(state.occupancyPercent),
    direction: toIndex > fromIndex ? 'outbound' : 'inbound',
    routePosition: getRoutePosition(
      fromIndex,
      toIndex,
      state.progress,
      route.stops.length,
    ),
    etaToNextStopMinutes: Number((etaByStopId[nextStop.id] ?? 0).toFixed(1)),
    etaByStopId,
    speedKph: Number(state.speedKph.toFixed(1)),
    trafficFactor: Number((state.trafficFactor || 1.0).toFixed(2)),
    ecoScore: Math.round((state.occupancyPercent / 100) * 100),
  };
}

export function useBusSimulation(routes: Route[], busSeeds: BusSeed[]) {
  const routeLookup = Object.fromEntries(routes.map((r) => [r.id, r])) as Record<string, Route>;
  const routeSegments = Object.fromEntries(routes.map((r) => [r.id, getRouteSegmentMinutes(r)])) as Record<string, number[]>;

  const [simulationState, setSimulationState] = useState<SimulationBusState[]>(() =>
    busSeeds
      .filter((seed) => routeLookup[seed.routeId])
      .map((seed) => ({
        ...seed,
        dwellMinutesRemaining: seed.status === 'boarding' ? STOP_DWELL_MINUTES : 0,
        trafficFactor: 1.0 + Math.random() * 0.4,
      })),
  );

  // Re-sync simulation state when busSeeds or routes change from admin panel
  useEffect(() => {
    setSimulationState((prevState) => {
      const existingIds = new Set(prevState.map((s) => s.id));
      const newSeedIds = new Set(busSeeds.map((s) => s.id));

      // Keep existing states that still have a matching seed
      const kept = prevState.filter((s) => newSeedIds.has(s.id) && routeLookup[s.routeId]);

      // Add brand new seeds
      const added = busSeeds
        .filter((seed) => !existingIds.has(seed.id) && routeLookup[seed.routeId])
        .map((seed) => ({
          ...seed,
          dwellMinutesRemaining: seed.status === 'boarding' ? STOP_DWELL_MINUTES : 0,
          trafficFactor: 1.0 + Math.random() * 0.4,
        }));

      // Update existing buses with any admin-edited fields (label, occupancy, speed, status)
      const updated = kept.map((state) => {
        const seed = busSeeds.find((s) => s.id === state.id);
        if (!seed) return state;
        return {
          ...state,
          label: seed.label,
          routeId: seed.routeId,
          occupancyPercent: seed.occupancyPercent !== state.occupancyPercent ? seed.occupancyPercent : state.occupancyPercent,
          speedKph: seed.speedKph !== state.speedKph ? seed.speedKph : state.speedKph,
        };
      });

      return [...updated, ...added];
    });
  }, [busSeeds, routes]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSimulationState((currentState) =>
        currentState.map((s) => advanceState(s, routeLookup, routeSegments)),
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [routes]);

  return simulationState
    .map((s) => toPublicBus(s, routeLookup, routeSegments))
    .filter((bus): bus is Bus => bus !== null);
}
