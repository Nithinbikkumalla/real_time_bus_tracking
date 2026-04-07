import { CrowdLevel, Location, Route } from '../types';

const BASE_SPEED_METERS_PER_MINUTE = 420;
export const STOP_DWELL_MINUTES = 1.0;
export const SIM_MINUTES_PER_TICK = 0.5;

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeStopName(value: string) {
  return value.trim().toLowerCase();
}

export function getCanonicalStopName(routes: Route[], query: string) {
  const normalizedQuery = normalizeStopName(query);
  if (!normalizedQuery) {
    return null;
  }

  const uniqueStops = getRouteStopOptions(routes);
  const exactMatch = uniqueStops.find((stopName) => normalizeStopName(stopName) === normalizedQuery);
  if (exactMatch) {
    return exactMatch;
  }

  const partialMatches = uniqueStops.filter((stopName) =>
    normalizeStopName(stopName).includes(normalizedQuery),
  );

  return partialMatches.length === 1 ? partialMatches[0] : null;
}

export function getRouteStopOptions(routes: Route[]) {
  return Array.from(
    new Set(routes.flatMap((route) => route.stops.map((stop) => stop.name))),
  ).sort((left, right) => left.localeCompare(right));
}

export function calculateDistanceMeters(from: Location, to: Location) {
  const radius = 6371e3;
  const fromLat = (from.lat * Math.PI) / 180;
  const toLat = (to.lat * Math.PI) / 180;
  const deltaLat = ((to.lat - from.lat) * Math.PI) / 180;
  const deltaLng = ((to.lng - from.lng) * Math.PI) / 180;

  const haversine =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

  return radius * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function interpolateLocation(from: Location, to: Location, progress: number) {
  return {
    lat: from.lat + (to.lat - from.lat) * progress,
    lng: from.lng + (to.lng - from.lng) * progress,
  };
}

export function getRouteSegmentMinutes(route: Route) {
  return route.stops.slice(0, -1).map((stop, index) => {
    const nextStop = route.stops[index + 1];
    const distanceMeters = calculateDistanceMeters(stop.location, nextStop.location);
    return Math.max(1.3, distanceMeters / BASE_SPEED_METERS_PER_MINUTE);
  });
}

export function estimateTripMinutes(route: Route, sourceStopId: string, destinationStopId: string) {
  const sourceIndex = route.stops.findIndex((stop) => stop.id === sourceStopId);
  const destinationIndex = route.stops.findIndex((stop) => stop.id === destinationStopId);

  if (sourceIndex === -1 || destinationIndex === -1 || sourceIndex === destinationIndex) {
    return 0;
  }

  const segmentMinutes = getRouteSegmentMinutes(route);
  const startIndex = Math.min(sourceIndex, destinationIndex);
  const endIndex = Math.max(sourceIndex, destinationIndex);
  let totalMinutes = 0;

  for (let index = startIndex; index < endIndex; index += 1) {
    totalMinutes += segmentMinutes[index] ?? 1.5;
  }

  totalMinutes += Math.max(0, endIndex - startIndex - 1) * STOP_DWELL_MINUTES;
  return Math.round(totalMinutes);
}

export function getCrowdLevel(occupancyPercent: number): CrowdLevel {
  if (occupancyPercent < 45) {
    return 'low';
  }

  if (occupancyPercent < 75) {
    return 'medium';
  }

  return 'high';
}

export function getRoutePosition(
  fromStopIndex: number,
  toStopIndex: number,
  progress: number,
  stopCount: number,
) {
  const rawPosition =
    toStopIndex > fromStopIndex ? fromStopIndex + progress : fromStopIndex - progress;
  return clamp(rawPosition / Math.max(1, stopCount - 1), 0, 1);
}

export function formatEta(minutes: number) {
  if (!Number.isFinite(minutes)) {
    return 'N/A';
  }

  const rounded = Math.max(1, Math.round(minutes));
  return rounded === 1 ? '1 min' : `${rounded} mins`;
}

export function getCrowdPercentageLabel(occupancyPercent: number) {
  if (occupancyPercent >= 95) {
    return 'Full';
  }

  return `${occupancyPercent}% occupied`;
}

export function getCrowdLevelClasses(crowdLevel: CrowdLevel) {
  switch (crowdLevel) {
    case 'low':
      return {
        badge: 'bg-emerald-100 text-emerald-700',
        bar: 'bg-emerald-500',
      };
    case 'medium':
      return {
        badge: 'bg-amber-100 text-amber-700',
        bar: 'bg-amber-500',
      };
    default:
      return {
        badge: 'bg-rose-100 text-rose-700',
        bar: 'bg-rose-500',
      };
  }
}
