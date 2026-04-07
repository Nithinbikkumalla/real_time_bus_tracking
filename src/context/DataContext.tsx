import React, { createContext, useContext, useEffect, useState } from 'react';
import { BusSeed, Route } from '../types';
import { MOCK_ROUTES as DEFAULT_ROUTES, MOCK_BUS_SEEDS as DEFAULT_BUS_SEEDS } from '../data/mockData';

interface DataContextValue {
  routes: Route[];
  busSeeds: BusSeed[];
  setRoutes: React.Dispatch<React.SetStateAction<Route[]>>;
  setBusSeeds: React.Dispatch<React.SetStateAction<BusSeed[]>>;
  resetToDefaults: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

const ROUTES_KEY = 'transittrack_routes';
const BUSES_KEY = 'transittrack_buses';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
  } catch {
    // ignore
  }
  return fallback;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [routes, setRoutes] = useState<Route[]>(() =>
    loadFromStorage(ROUTES_KEY, DEFAULT_ROUTES),
  );
  const [busSeeds, setBusSeeds] = useState<BusSeed[]>(() =>
    loadFromStorage(BUSES_KEY, DEFAULT_BUS_SEEDS),
  );

  useEffect(() => {
    localStorage.setItem(ROUTES_KEY, JSON.stringify(routes));
  }, [routes]);

  useEffect(() => {
    localStorage.setItem(BUSES_KEY, JSON.stringify(busSeeds));
  }, [busSeeds]);

  function resetToDefaults() {
    setRoutes([...DEFAULT_ROUTES]);
    setBusSeeds([...DEFAULT_BUS_SEEDS]);
    localStorage.removeItem(ROUTES_KEY);
    localStorage.removeItem(BUSES_KEY);
  }

  return (
    <DataContext.Provider value={{ routes, busSeeds, setRoutes, setBusSeeds, resetToDefaults }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used inside DataProvider');
  }
  return context;
}
