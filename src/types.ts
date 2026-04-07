export interface Location {
  lat: number;
  lng: number;
}

export interface Stop {
  id: string;
  name: string;
  location: Location;
}

export interface Route {
  id: string;
  name: string;
  color: string;
  frequencyMinutes: number;
  serviceStart: string;
  serviceEnd: string;
  stops: Stop[];
}

export type BusStatus = 'on-time' | 'delayed' | 'boarding';
export type CrowdLevel = 'low' | 'medium' | 'high';
export type BusDirection = 'outbound' | 'inbound';

export interface Bus {
  id: string;
  label: string;
  routeId: string;
  location: Location;
  heading: number;
  currentStopId: string;
  nextStopId: string;
  status: BusStatus;
  lastUpdated: Date;
  occupancyPercent: number;
  crowdLevel: CrowdLevel;
  direction: BusDirection;
  routePosition: number;
  etaToNextStopMinutes: number;
  etaByStopId: Record<string, number>;
  speedKph: number;
  trafficFactor: number;
  ecoScore: number;
}

export interface BusSeed {
  id: string;
  label: string;
  routeId: string;
  fromStopIndex: number;
  toStopIndex: number;
  progress: number;
  occupancyPercent: number;
  status: BusStatus;
  speedKph: number;
}
