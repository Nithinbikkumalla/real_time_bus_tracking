import React, { useEffect, useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Bus as BusIcon,
  Clock3,
  LocateFixed,
  MapPinned,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import { RouteVisualizer } from './components/RouteVisualizer';
import { BusSeatMap } from './components/BusSeatMap';
import { ThemeToggle } from './components/ThemeToggle';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './components/AdminDashboard';
import { useAuth } from './context/AuthContext';
import { useData } from './context/DataContext';
import { useBusSimulation } from './hooks/useBusSimulation';
import {
  estimateTripMinutes,
  formatEta,
  getCanonicalStopName,
  getCrowdLevelClasses,
  getCrowdPercentageLabel,
  getRouteStopOptions,
} from './lib/simulation';
import { Bus, Route, Stop } from './types';

interface BusEntry {
  bus: Bus;
  etaToSourceMinutes: number;
}

interface SearchMatch {
  route: Route;
  sourceStop: Stop;
  destinationStop: Stop;
  tripMinutes: number;
  buses: BusEntry[];
}

export default function App() {
  const { isAuthenticated } = useAuth();
  const { routes, busSeeds } = useData();
  const buses = useBusSimulation(routes, busSeeds);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [page, setPage] = useState<'dashboard' | 'admin' | 'bus-detail'>('dashboard');
  const [searchRequest, setSearchRequest] = useState<{
    sourceName: string;
    destinationName: string;
  } | null>(null);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [arrivalAlert, setArrivalAlert] = useState<string | null>(null);
  const alertKeyRef = useRef<string | null>(null);
  const stopOptions = getRouteStopOptions(routes);

  const searchMatches = searchRequest
    ? buildSearchMatches(searchRequest.sourceName, searchRequest.destinationName, buses, routes)
    : [];

  const selectedBus = buses.find((bus) => bus.id === selectedBusId) ?? null;
  const trackedMatch = searchMatches.find((match) =>
    match.buses.some((entry) => entry.bus.id === selectedBusId),
  );

  useEffect(() => {
    if (theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (!trackedMatch || !selectedBus) {
      return;
    }

    const destinationStopId = trackedMatch.destinationStop.id;
    const alertKey = `${trackedMatch.route.id}:${selectedBus.id}:${destinationStopId}`;
    const etaToDestination = selectedBus.etaByStopId[destinationStopId] ?? Number.POSITIVE_INFINITY;

    if (
      alertKeyRef.current !== alertKey &&
      (selectedBus.currentStopId === destinationStopId || etaToDestination <= 1)
    ) {
      alertKeyRef.current = alertKey;
      const message = `You have arrived at your destination on ${selectedBus.label}. Please get ready to disembark at ${trackedMatch.destinationStop.name}.`;
      setArrivalAlert(message);
      speakAnnouncement(message);
    }
  }, [selectedBus, trackedMatch]);

  useEffect(() => {
    if (!arrivalAlert) {
      return;
    }

    const timeout = window.setTimeout(() => setArrivalAlert(null), 7000);
    return () => window.clearTimeout(timeout);
  }, [arrivalAlert]);

  const totalCrowdAverage = Math.round(
    buses.reduce((sum, bus) => sum + bus.occupancyPercent, 0) / Math.max(1, buses.length),
  );
  const delayedCount = buses.filter((bus) => bus.status === 'delayed').length;

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!fromLocation.trim() || !toLocation.trim()) {
      setSearchMessage('Please enter both source and destination');
      return;
    }

    const sourceName = getCanonicalStopName(routes, fromLocation);
    const destinationName = getCanonicalStopName(routes, toLocation);

    if (!sourceName || !destinationName) {
      setSearchMessage('Please choose source and destination from the available stop list.');
      return;
    }

    if (sourceName === destinationName) {
      setSearchMessage('Source and destination must be different stops.');
      return;
    }

    setSearchRequest({ sourceName, destinationName });
    setSearchMessage(null);
    setArrivalAlert(null);
    alertKeyRef.current = null;
    speakAnnouncement(`Searching routes from ${sourceName} to ${destinationName}.`);
  }

  function speakAnnouncement(text: string) {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.volume = 0.5;
    window.speechSynthesis.speak(utterance);
  }

  function openBusDetail(busId: string) {
    setSelectedBusId(busId);
    setArrivalAlert(null);
    alertKeyRef.current = null;
    setPage('bus-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBackToDashboard() {
    setPage('dashboard');
    setSelectedBusId(null);
  }

  // ─── Admin pages ─────────────────────────────
  if (page === 'admin') {
    if (!isAuthenticated) {
      return (
        <main className={`min-h-screen transition-colors duration-500 ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
          <AdminLogin theme={theme} />
        </main>
      );
    }
    return (
      <main className={`min-h-screen transition-colors duration-500 ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        <AdminDashboard theme={theme} onBack={() => setPage('dashboard')} />
      </main>
    );
  }

  // ─── Bus Detail Page (full page) ──────────────
  if (page === 'bus-detail' && selectedBus) {
    const busRoute = getRouteById(selectedBus.routeId, routes);
    const isDark = theme === 'dark';

    return (
      <main className={`min-h-screen bg-transparent transition-colors duration-500 ${isDark ? 'dark text-slate-100' : 'text-slate-900'}`}>
        <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-6 lg:px-8">

          {/* Back Button + Header */}
          <header className="glass-panel rounded-[2rem] px-6 py-5 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={goBackToDashboard}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-all hover:scale-105 ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:border-blue-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-blue-600 hover:border-blue-400 shadow-sm'
                  }`}
                >
                  <ArrowLeft size={20} />
                </button>
                <div>
                  <h1 className={`text-2xl font-black tracking-tight md:text-3xl ${isDark ? 'text-white' : 'text-slate-950'}`}>
                    {selectedBus.label}
                  </h1>
                  <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {busRoute.name} · Updated {formatDistanceToNow(selectedBus.lastUpdated, { addSuffix: true })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-4 py-2 text-sm font-bold uppercase tracking-wider ${
                    selectedBus.status === 'on-time'
                      ? 'bg-emerald-100 text-emerald-700'
                      : selectedBus.status === 'delayed'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {selectedBus.status}
                </span>
                <ThemeToggle theme={theme} setTheme={setTheme} />
              </div>
            </div>
          </header>

          {/* Key Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              icon={<Users size={20} />}
              label="Crowd Level"
              value={getCrowdPercentageLabel(selectedBus.occupancyPercent)}
              helper={`${selectedBus.crowdLevel.toUpperCase()} load`}
              tone="sky"
              theme={theme}
            />
            <MetricCard
              icon={<Clock3 size={20} />}
              label="ETA to Next Stop"
              value={formatEta(selectedBus.etaToNextStopMinutes)}
              helper={getStopName(busRoute, selectedBus.nextStopId)}
              tone="emerald"
              theme={theme}
            />
            <MetricCard
              icon={<LocateFixed size={20} />}
              label="Traffic Index"
              value={selectedBus.trafficFactor.toFixed(1)}
              helper={selectedBus.trafficFactor > 1.2 ? 'Heavy Congestion' : 'Clear Routes'}
              tone={selectedBus.trafficFactor > 1.2 ? 'rose' : 'emerald'}
              theme={theme}
            />
            <MetricCard
              icon={<BellRing size={20} />}
              label="Eco-Impact Score"
              value={`${selectedBus.ecoScore}/100`}
              helper="Carbon footprint reduced"
              tone="sky"
              theme={theme}
            />
          </div>

          {/* Route Visualizer — full width */}
          <section className={`rounded-[2rem] border p-6 md:p-8 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-950'}`}>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                  Simulated Route Movement
                </div>
                <div className="mt-2 text-xl font-bold text-white">
                  {busRoute.name}
                </div>
              </div>
              <div className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                Live Position
              </div>
            </div>
            <RouteVisualizer
              route={busRoute}
              bus={selectedBus}
              sourceStopId={trackedMatch?.sourceStop.id ?? null}
              destinationStopId={trackedMatch?.destinationStop.id ?? null}
            />
          </section>

          {/* Crowd Monitor + Bus Info — two columns */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Crowd Monitor */}
            <section className={`rounded-[2rem] border p-6 ${isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white/90'}`}>
              <div className={`text-xs font-bold uppercase tracking-[0.2em] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Current Crowd Monitor
              </div>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <div className={`text-5xl font-black ${isDark ? 'text-white' : 'text-slate-950'}`}>
                    {selectedBus.occupancyPercent}%
                  </div>
                  <div className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {selectedBus.status === 'boarding'
                      ? 'Passengers boarding at current stop'
                      : 'Occupancy adjusts as the bus moves stop to stop'}
                  </div>
                </div>
                <span
                  className={`rounded-full px-4 py-2 text-sm font-bold ${getCrowdLevelClasses(selectedBus.crowdLevel).badge}`}
                >
                  {selectedBus.crowdLevel.toUpperCase()}
                </span>
              </div>

              <div className={`mt-5 h-4 overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <div
                  className={`h-full rounded-full transition-all duration-700 ${getCrowdLevelClasses(selectedBus.crowdLevel).bar}`}
                  style={{ width: `${selectedBus.occupancyPercent}%` }}
                />
              </div>

              <div className="mt-8">
                <BusSeatMap
                  occupancyPercent={selectedBus.occupancyPercent}
                  crowdLevel={selectedBus.crowdLevel}
                />
              </div>
            </section>

            {/* Bus Details */}
            <section className={`rounded-[2rem] border p-6 ${isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white/90'}`}>
              <div className={`text-xs font-bold uppercase tracking-[0.2em] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Bus Information
              </div>

              <div className="mt-5 space-y-3">
                <DetailRow label="Bus ID" value={selectedBus.label} theme={theme} />
                <DetailRow label="Route" value={busRoute.name} theme={theme} />
                <DetailRow label="Current Stop" value={getStopName(busRoute, selectedBus.currentStopId)} theme={theme} />
                <DetailRow label="Next Stop" value={getStopName(busRoute, selectedBus.nextStopId)} theme={theme} />
                <DetailRow label="Speed" value={`${selectedBus.speedKph} km/h`} theme={theme} />
                <DetailRow label="Direction" value={selectedBus.direction === 'outbound' ? '→ Outbound' : '← Inbound'} theme={theme} />
                <DetailRow label="Simulated GPS" value={`${selectedBus.location.lat.toFixed(4)}, ${selectedBus.location.lng.toFixed(4)}`} theme={theme} />
                <DetailRow label="Heading" value={`${selectedBus.heading.toFixed(0)}°`} theme={theme} />
              </div>

              {/* Eco Analysis */}
              <div className={`mt-6 rounded-2xl p-5 ${isDark ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-blue-50 border border-blue-100'}`}>
                <div className={`flex items-center gap-3 mb-3 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                  <BellRing size={16} />
                  <span className="text-xs font-bold uppercase tracking-widest">Eco Analysis</span>
                </div>
                <p className={`text-sm leading-relaxed ${isDark ? 'text-blue-200/70' : 'text-blue-700/70'}`}>
                  By choosing this bus, you've helped reduce carbon emissions by approximately
                  <span className={`font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}> {Math.round(selectedBus.occupancyPercent * 0.45)}kg </span>
                  compared to individual car travel on this route.
                </p>
              </div>
            </section>
          </div>
        </div>

        {/* Arrival alert */}
        {arrivalAlert && (
          <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-[1.5rem] border border-emerald-200 bg-white px-5 py-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-full bg-emerald-100 p-2 text-emerald-700">
                <BellRing size={18} />
              </div>
              <div>
                <div className="font-semibold text-slate-950">Destination Alert</div>
                <div className="mt-1 text-sm leading-6 text-slate-600">{arrivalAlert}</div>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // ─── Main Dashboard Page ──────────────────────
  return (
    <main className={`min-h-screen bg-transparent transition-colors duration-500 ${theme === 'dark' ? 'dark text-slate-100' : 'text-slate-900'}`}>
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8">

        {/* ─── Header ─── */}
        <header className="glass-panel rounded-[2.5rem] p-8 md:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-5">
              <div className="flex items-center justify-between lg:justify-start lg:gap-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-600/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:bg-blue-400/10 dark:text-blue-400">
                  <BellRing size={14} className="animate-pulse" />
                  Live Network Status
                </div>
                <ThemeToggle theme={theme} setTheme={setTheme} />
                <button
                  onClick={() => setPage('admin')}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all hover:scale-105 ${
                    theme === 'dark'
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:border-blue-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-blue-600 hover:border-blue-300'
                  }`}
                >
                  <Shield size={14} />
                  Admin
                </button>
              </div>
              <div className="space-y-4">
                <h1
                  style={{ color: theme === 'dark' ? '#ffffff' : undefined }}
                  className={`text-5xl font-black tracking-tight md:text-6xl transition-colors duration-500 ${theme === 'dark' ? '' : 'text-slate-950'}`}
                >
                  Real-Time Bus Tracking System
                </h1>
                <p
                  style={{ color: theme === 'dark' ? '#cbd5e1' : undefined }}
                  className={`max-w-2xl text-lg leading-relaxed transition-colors duration-500 ${theme === 'dark' ? '' : 'text-slate-600'}`}
                >
                  A modern, AI-integrated transit monitor. Track live bus locations, manage crowd densities,
                  and receive precise destination alerts for an optimized commute.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                icon={<BusIcon size={20} />}
                label="Active Fleet"
                value={`${buses.length}`}
                tone="emerald"
                theme={theme}
              />
              <StatCard
                icon={<Users size={20} />}
                label="Mean Occupancy"
                value={`${totalCrowdAverage}%`}
                tone="sky"
                theme={theme}
              />
              <StatCard
                icon={<AlertTriangle size={20} />}
                label="Delayed"
                value={`${delayedCount}`}
                tone="rose"
                theme={theme}
              />
            </div>
          </div>
        </header>

        {/* ─── Search Section (full width) ─── */}
        <section className="glass-card rounded-[2rem] p-6 md:p-8">
          <div className="mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
            <Search size={14} />
            Plan Journey
          </div>
          <form className="space-y-5" onSubmit={handleSearch}>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <label className="pl-1 text-sm font-semibold text-slate-700 dark:text-slate-300">From Location</label>
                <input
                  list="stop-options"
                  value={fromLocation}
                  onChange={(event) => setFromLocation(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white/50 px-5 py-4 text-sm text-slate-900 outline-none transition-all duration-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/5 hover:border-blue-300 placeholder:text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-white dark:focus:border-blue-500"
                  placeholder="Enter source location"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <label className="pl-1 text-sm font-semibold text-slate-700 dark:text-slate-300">To Location</label>
                <input
                  list="stop-options"
                  value={toLocation}
                  onChange={(event) => setToLocation(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white/50 px-5 py-4 text-sm text-slate-900 outline-none transition-all duration-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/5 hover:border-blue-300 placeholder:text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-white dark:focus:border-blue-500"
                  placeholder="Enter destination location"
                  autoComplete="off"
                />
              </div>
            </div>

            <datalist id="stop-options">
              <option value="" disabled>Select Location</option>
              {stopOptions.map((stopName) => (
                <option key={stopName} value={stopName} />
              ))}
            </datalist>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-sm font-bold text-white transition-all duration-300 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/20 active:scale-[0.98]"
            >
              <Search size={18} />
              Search Available Buses
            </button>
          </form>

          {searchMessage && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600 border border-rose-100 flex items-center gap-3">
              <AlertTriangle size={16} />
              {searchMessage}
            </div>
          )}
        </section>

        {/* ─── Search Results (full width) ─── */}
        {searchRequest && (
          <section className={`glass-card rounded-[2rem] p-6 md:p-8 ${theme === 'dark' ? 'bg-slate-900/60' : ''}`}>
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <div className={`text-xs font-bold uppercase tracking-[0.2em] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                  Live Results
                </div>
                <h2 className={`mt-2 text-2xl font-black ${theme === 'dark' ? 'text-white' : 'text-slate-950'}`}>
                  {searchRequest.sourceName} → {searchRequest.destinationName}
                </h2>
              </div>
              <div className={`rounded-full border px-3 py-2 text-sm ${theme === 'dark' ? 'border-slate-800 bg-slate-900 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                {searchMatches.reduce((sum, match) => sum + match.buses.length, 0)} buses found
              </div>
            </div>

            <div className="space-y-4">
              {searchMatches.map((match) => (
                <article
                  key={match.route.id}
                  className={`rounded-[1.5rem] border p-5 ${theme === 'dark' ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200 bg-slate-50/80'}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: match.route.color }} />
                        <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-950'}`}>{match.route.name}</h3>
                      </div>
                      <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        {match.sourceStop.name} to {match.destinationStop.name} · Approx trip {formatEta(match.tripMinutes)}
                      </p>
                    </div>
                    <div className={`rounded-2xl px-3 py-2 text-sm shadow-sm ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600'}`}>
                      Every {match.route.frequencyMinutes} mins · Service {match.route.serviceStart} - {match.route.serviceEnd}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {match.buses.map((entry) => {
                      const crowdClasses = getCrowdLevelClasses(entry.bus.crowdLevel);
                      return (
                        <button
                          key={entry.bus.id}
                          type="button"
                          onClick={() => openBusDetail(entry.bus.id)}
                          className={`w-full cursor-pointer rounded-[1.35rem] border px-5 py-4 text-left transition-all hover:shadow-lg hover:scale-[1.02] ${
                            theme === 'dark'
                              ? 'border-slate-700 bg-slate-800/60 hover:border-blue-500 hover:bg-slate-800'
                              : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-blue-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <BusIcon size={18} />
                              <span className="text-base font-bold">{entry.bus.label}</span>
                            </div>
                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${crowdClasses.badge}`}>
                              {entry.bus.status}
                            </span>
                          </div>
                          <div className={`mt-2 text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                            ETA: {formatEta(entry.etaToSourceMinutes)} · Next: {getStopName(match.route, entry.bus.nextStopId)}
                          </div>
                          <div className={`mt-1 text-xs ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                            {getCrowdPercentageLabel(entry.bus.occupancyPercent)} · {entry.bus.speedKph} km/h
                          </div>
                          <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-blue-500">
                            View Details →
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </article>
              ))}

              {searchMatches.length === 0 && (
                <div className={`rounded-[1.5rem] border border-dashed px-4 py-10 text-center text-sm ${theme === 'dark' ? 'border-slate-700 bg-slate-800/20 text-slate-500' : 'border-slate-300 bg-slate-50 text-slate-500'}`}>
                  No buses currently serve that exact source and destination pair. Try another
                  combination from the available stop list.
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── Active Simulation Feed (full width) ─── */}
        <section className={`glass-card rounded-[2rem] p-6 md:p-8 ${theme === 'dark' ? 'bg-slate-900/40' : ''}`}>
          <div className={`mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
            <Clock3 size={16} />
            Active Simulation Feed — All Buses
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {buses.map((bus) => {
              const crowdClasses = getCrowdLevelClasses(bus.crowdLevel);
              return (
                <button
                  key={bus.id}
                  onClick={() => openBusDetail(bus.id)}
                  className={`cursor-pointer text-left rounded-[1.35rem] border px-5 py-5 transition-all hover:shadow-lg hover:scale-[1.02] ${
                    theme === 'dark'
                      ? 'border-slate-800 bg-slate-950/30 hover:border-blue-500 hover:bg-slate-900/60'
                      : 'border-slate-200 bg-white/80 hover:border-blue-400 hover:shadow-blue-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className={`text-base font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-950'}`}>
                        <BusIcon size={16} className="mr-2 inline-block -mt-0.5" />
                        {bus.label}
                      </div>
                      <div className={`mt-1 text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                        {getRouteById(bus.routeId, routes).name}
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${crowdClasses.badge}`}>
                      {bus.status}
                    </span>
                  </div>
                  <div className={`mt-3 flex items-center justify-between text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>
                    <span>Next: {getStopName(getRouteById(bus.routeId, routes), bus.nextStopId)}</span>
                    <span>{bus.occupancyPercent}% occupied</span>
                  </div>
                  <div className={`mt-3 h-2 overflow-hidden rounded-full ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-100'}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${crowdClasses.bar}`}
                      style={{ width: `${bus.occupancyPercent}%` }}
                    />
                  </div>
                  <div className="mt-3 text-xs font-semibold text-blue-500">
                    View Details →
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

// ─── Helper Functions ──────────────────────────

function buildSearchMatches(sourceName: string, destinationName: string, buses: Bus[], routes: Route[]) {
  return routes.flatMap((route) => {
    const sourceStop = route.stops.find((stop) => stop.name === sourceName);
    const destinationStop = route.stops.find((stop) => stop.name === destinationName);

    if (!sourceStop || !destinationStop || sourceStop.id === destinationStop.id) {
      return [];
    }

    const routeBuses = buses
      .filter((bus) => bus.routeId === route.id)
      .map((bus) => ({
        bus,
        etaToSourceMinutes: bus.etaByStopId[sourceStop.id] ?? Number.POSITIVE_INFINITY,
      }))
      .sort((left, right) => left.etaToSourceMinutes - right.etaToSourceMinutes);

    if (routeBuses.length === 0) {
      return [];
    }

    return [
      {
        route,
        sourceStop,
        destinationStop,
        tripMinutes: estimateTripMinutes(route, sourceStop.id, destinationStop.id),
        buses: routeBuses,
      },
    ];
  });
}

function getRouteById(routeId: string, routes: Route[]) {
  return routes.find((route) => route.id === routeId) ?? routes[0];
}

function getStopName(route: Route, stopId: string) {
  return route.stops.find((stop) => stop.id === stopId)?.name ?? 'Unknown stop';
}

// ─── Sub‑components ────────────────────────────

function StatCard({
  icon,
  label,
  value,
  tone,
  theme,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: 'amber' | 'emerald' | 'sky' | 'rose';
  theme: 'light' | 'dark';
}) {
  const toneClasses = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
    sky: 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
    rose: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20',
  };

  return (
    <div className={`rounded-3xl border px-6 py-6 transition-all duration-300 hover:scale-[1.02] ${toneClasses[tone as keyof typeof toneClasses] || toneClasses.sky}`}>
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-80">
        {icon}
        {label}
      </div>
      <div className={`mt-3 text-4xl font-black tracking-tighter ${theme === 'dark' ? 'text-white' : ''}`}>{value}</div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  helper,
  tone,
  theme,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helper: string;
  tone: 'emerald' | 'sky' | 'rose';
  theme: 'light' | 'dark';
}) {
  const isDark = theme === 'dark';
  const toneClasses = {
    emerald: isDark ? 'border-emerald-500/20 bg-emerald-500/10' : 'border-emerald-100 bg-emerald-50',
    sky: isDark ? 'border-blue-500/20 bg-blue-500/10' : 'border-blue-100 bg-blue-50',
    rose: isDark ? 'border-rose-500/20 bg-rose-500/10' : 'border-rose-100 bg-rose-50',
  };

  return (
    <div className={`rounded-[1.5rem] border p-5 transition-all duration-300 hover:scale-[1.02] ${toneClasses[tone]}`}>
      <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        {icon}
        {label}
      </div>
      <div className={`mt-3 text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-950'}`}>{value}</div>
      <div className={`mt-1 text-[11px] font-medium uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{helper}</div>
    </div>
  );
}

function DetailRow({ label, value, theme }: { label: string; value: string; theme: 'light' | 'dark' }) {
  const isDark = theme === 'dark';
  return (
    <div className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-3 ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
      <span className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{label}</span>
      <span className={`text-sm font-semibold text-right ${isDark ? 'text-white' : 'text-slate-900'}`}>{value}</span>
    </div>
  );
}
