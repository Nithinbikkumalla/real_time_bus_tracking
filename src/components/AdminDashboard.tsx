import React, { useState } from 'react';
import {
  ArrowLeft,
  Bus as BusIcon,
  ChevronDown,
  ChevronUp,
  Fuel,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Route as RouteIcon,
  Save,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { BusSeed, Route, Stop } from '../types';

type Tab = 'routes' | 'buses' | 'settings';

interface AdminDashboardProps {
  theme: 'light' | 'dark';
  onBack: () => void;
}

/* ─────────── Main Dashboard ─────────── */
export function AdminDashboard({ theme, onBack }: AdminDashboardProps) {
  const { logout, username } = useAuth();
  const { routes, busSeeds, setRoutes, setBusSeeds, resetToDefaults } = useData();
  const [activeTab, setActiveTab] = useState<Tab>('routes');
  const isDark = theme === 'dark';

  function handleLogout() {
    logout();
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'routes', label: 'Routes & Stops', icon: <RouteIcon size={16} /> },
    { id: 'buses', label: 'Fleet Management', icon: <BusIcon size={16} /> },
    { id: 'settings', label: 'System Settings', icon: <Settings size={16} /> },
  ];

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-4 py-6 lg:px-8">
        {/* Header */}
        <header
          className={`glass-panel flex flex-wrap items-center justify-between gap-4 rounded-[2rem] px-6 py-5 md:px-8`}
        >
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all hover:scale-105 ${
                isDark
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className={`text-xl font-black tracking-tight md:text-2xl ${isDark ? 'text-white' : 'text-slate-950'}`}>
                Admin Control Panel
              </h1>
              <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Logged in as <span className="font-bold text-blue-500">{username}</span>
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 transition-all hover:bg-rose-100 hover:shadow-md"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </header>

        {/* Tabs */}
        <nav className="flex gap-2 overflow-x-auto px-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-5 py-3 text-sm font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : isDark
                    ? 'bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-white'
                    : 'bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div className="flex-1">
          {activeTab === 'routes' && (
            <RoutesPanel routes={routes} setRoutes={setRoutes} isDark={isDark} />
          )}
          {activeTab === 'buses' && (
            <BusesPanel busSeeds={busSeeds} setBusSeeds={setBusSeeds} routes={routes} isDark={isDark} />
          )}
          {activeTab === 'settings' && (
            <SettingsPanel
              isDark={isDark}
              routes={routes}
              busSeeds={busSeeds}
              onReset={resetToDefaults}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────── Routes Panel ─────────── */
function RoutesPanel({
  routes,
  setRoutes,
  isDark,
}: {
  routes: Route[];
  setRoutes: React.Dispatch<React.SetStateAction<Route[]>>;
  isDark: boolean;
}) {
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [editingStop, setEditingStop] = useState<{ routeId: string; stop: Stop } | null>(null);
  const [isAddingRoute, setIsAddingRoute] = useState(false);
  const [isAddingStop, setIsAddingStop] = useState<string | null>(null);

  function deleteRoute(routeId: string) {
    if (confirm('Are you sure you want to delete this route? All associated buses will be orphaned.')) {
      setRoutes((prev) => prev.filter((r) => r.id !== routeId));
    }
  }

  function saveRouteEdit(updated: Route) {
    setRoutes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setEditingRoute(null);
  }

  function addRoute(route: Route) {
    setRoutes((prev) => [...prev, route]);
    setIsAddingRoute(false);
  }

  function deleteStop(routeId: string, stopId: string) {
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId
          ? { ...r, stops: r.stops.filter((s) => s.id !== stopId) }
          : r,
      ),
    );
  }

  function saveStopEdit(routeId: string, updated: Stop) {
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId
          ? { ...r, stops: r.stops.map((s) => (s.id === updated.id ? updated : s)) }
          : r,
      ),
    );
    setEditingStop(null);
  }

  function addStop(routeId: string, stop: Stop) {
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId ? { ...r, stops: [...r.stops, stop] } : r,
      ),
    );
    setIsAddingStop(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>
          Manage Routes ({routes.length})
        </h2>
        <button
          onClick={() => setIsAddingRoute(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-blue-700 hover:shadow-lg"
        >
          <Plus size={16} />
          Add Route
        </button>
      </div>

      {isAddingRoute && (
        <RouteForm
          isDark={isDark}
          onSave={addRoute}
          onCancel={() => setIsAddingRoute(false)}
        />
      )}

      {routes.map((route) => (
        <div
          key={route.id}
          className={`overflow-hidden rounded-[1.5rem] border transition-all ${
            isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white/80'
          }`}
        >
          {editingRoute?.id === route.id ? (
            <RouteForm
              isDark={isDark}
              initial={editingRoute}
              onSave={saveRouteEdit}
              onCancel={() => setEditingRoute(null)}
            />
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <button
                  onClick={() => setExpandedRouteId(expandedRouteId === route.id ? null : route.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: route.color }}
                  />
                  <div>
                    <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>{route.name}</div>
                    <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      {route.stops.length} stops · Every {route.frequencyMinutes} min · {route.serviceStart} – {route.serviceEnd}
                    </div>
                  </div>
                  {expandedRouteId === route.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                <div className="flex gap-2">
                  <IconButton icon={<Pencil size={14} />} onClick={() => setEditingRoute({ ...route })} isDark={isDark} />
                  <IconButton icon={<Trash2 size={14} />} onClick={() => deleteRoute(route.id)} isDark={isDark} danger />
                </div>
              </div>

              {expandedRouteId === route.id && (
                <div className={`border-t px-5 py-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      Stops
                    </h3>
                    <button
                      onClick={() => setIsAddingStop(route.id)}
                      className="flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
                    >
                      <Plus size={12} />
                      Add Stop
                    </button>
                  </div>

                  {isAddingStop === route.id && (
                    <StopForm
                      isDark={isDark}
                      onSave={(stop) => addStop(route.id, stop)}
                      onCancel={() => setIsAddingStop(null)}
                    />
                  )}

                  <div className="space-y-2">
                    {route.stops.map((stop, index) => (
                      <div key={stop.id}>
                        {editingStop?.routeId === route.id && editingStop?.stop.id === stop.id ? (
                          <StopForm
                            isDark={isDark}
                            initial={editingStop.stop}
                            onSave={(updated) => saveStopEdit(route.id, updated)}
                            onCancel={() => setEditingStop(null)}
                          />
                        ) : (
                          <div
                            className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ${
                              isDark ? 'bg-slate-800/40' : 'bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className={`flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold ${
                                isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-600'
                              }`}>
                                {index + 1}
                              </span>
                              <div>
                                <div className={`text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{stop.name}</div>
                                <div className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                  {stop.location.lat.toFixed(4)}, {stop.location.lng.toFixed(4)}
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <IconButton size="sm" icon={<Pencil size={12} />} onClick={() => setEditingStop({ routeId: route.id, stop: { ...stop } })} isDark={isDark} />
                              <IconButton
                                size="sm"
                                icon={<Trash2 size={12} />}
                                onClick={() => deleteStop(route.id, stop.id)}
                                isDark={isDark}
                                danger
                                disabled={route.stops.length <= 2}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

/* ─────────── Buses Panel ─────────── */
function BusesPanel({
  busSeeds,
  setBusSeeds,
  routes,
  isDark,
}: {
  busSeeds: BusSeed[];
  setBusSeeds: React.Dispatch<React.SetStateAction<BusSeed[]>>;
  routes: Route[];
  isDark: boolean;
}) {
  const [editingBus, setEditingBus] = useState<BusSeed | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  function deleteBus(busId: string) {
    if (confirm('Delete this bus from the fleet?')) {
      setBusSeeds((prev) => prev.filter((b) => b.id !== busId));
    }
  }

  function saveBusEdit(updated: BusSeed) {
    setBusSeeds((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setEditingBus(null);
  }

  function addBus(bus: BusSeed) {
    setBusSeeds((prev) => [...prev, bus]);
    setIsAdding(false);
  }

  // Group buses by route
  const busesByRoute = routes.map((route) => ({
    route,
    buses: busSeeds.filter((b) => b.routeId === route.id),
  }));

  const orphanedBuses = busSeeds.filter(
    (b) => !routes.some((r) => r.id === b.routeId),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>
          Fleet Management ({busSeeds.length} vehicles)
        </h2>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-blue-700 hover:shadow-lg"
        >
          <Plus size={16} />
          Add Bus
        </button>
      </div>

      {isAdding && (
        <BusForm
          isDark={isDark}
          routes={routes}
          onSave={addBus}
          onCancel={() => setIsAdding(false)}
        />
      )}

      {busesByRoute.map(({ route, buses }) => (
        <div key={route.id} className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: route.color }} />
            <h3 className={`text-sm font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {route.name} ({buses.length})
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {buses.map((bus) => (
              <div key={bus.id}>
                {editingBus?.id === bus.id ? (
                  <BusForm
                    isDark={isDark}
                    routes={routes}
                    initial={editingBus}
                    onSave={saveBusEdit}
                    onCancel={() => setEditingBus(null)}
                  />
                ) : (
                  <BusCard bus={bus} route={route} isDark={isDark} onEdit={() => setEditingBus({ ...bus })} onDelete={() => deleteBus(bus.id)} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {orphanedBuses.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-rose-500">Orphaned Buses (no valid route)</h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {orphanedBuses.map((bus) => (
              <div key={bus.id}>
                <BusCard bus={bus} isDark={isDark} onEdit={() => setEditingBus({ ...bus })} onDelete={() => deleteBus(bus.id)} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────── Settings Panel ─────────── */
function SettingsPanel({
  isDark,
  routes,
  busSeeds,
  onReset,
}: {
  isDark: boolean;
  routes: Route[];
  busSeeds: BusSeed[];
  onReset: () => void;
}) {
  const totalStops = routes.reduce((sum, r) => sum + r.stops.length, 0);

  return (
    <div className="space-y-6">
      <div
        className={`rounded-[1.5rem] border p-6 ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white/80'
        }`}
      >
        <h2 className={`mb-4 text-lg font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>System Overview</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatBlock label="Total Routes" value={String(routes.length)} icon={<RouteIcon size={18} />} isDark={isDark} />
          <StatBlock label="Total Stops" value={String(totalStops)} icon={<MapPin size={18} />} isDark={isDark} />
          <StatBlock label="Total Buses" value={String(busSeeds.length)} icon={<BusIcon size={18} />} isDark={isDark} />
        </div>
      </div>

      <div
        className={`rounded-[1.5rem] border p-6 ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white/80'
        }`}
      >
        <h2 className={`mb-2 text-lg font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>Danger Zone</h2>
        <p className={`mb-4 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Reset all routes and buses to the original default configuration. This will undo all your customizations.
        </p>
        <button
          onClick={() => {
            if (confirm('This will reset ALL routes and buses to defaults. Are you sure?')) {
              onReset();
            }
          }}
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-bold text-rose-600 transition-all hover:bg-rose-100"
        >
          <RotateCcw size={16} />
          Reset to Factory Defaults
        </button>
      </div>
    </div>
  );
}

/* ─────────── Route Form ─────────── */
function RouteForm({
  isDark,
  initial,
  onSave,
  onCancel,
}: {
  isDark: boolean;
  initial?: Route;
  onSave: (route: Route) => void;
  onCancel: () => void;
}) {
  const isNew = !initial;
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? '#3b82f6');
  const [frequencyMinutes, setFrequencyMinutes] = useState(String(initial?.frequencyMinutes ?? 10));
  const [serviceStart, setServiceStart] = useState(initial?.serviceStart ?? '06:00');
  const [serviceEnd, setServiceEnd] = useState(initial?.serviceEnd ?? '22:00');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const route: Route = {
      id: initial?.id ?? `r_${Date.now()}`,
      name: name.trim() || 'Unnamed Route',
      color,
      frequencyMinutes: Number(frequencyMinutes) || 10,
      serviceStart,
      serviceEnd,
      stops: initial?.stops ?? [
        { id: `s_${Date.now()}_1`, name: 'Start Terminal', location: { lat: 17.4375, lng: 78.4483 } },
        { id: `s_${Date.now()}_2`, name: 'End Terminal', location: { lat: 17.4474, lng: 78.3762 } },
      ],
    };
    onSave(route);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-[1.5rem] border p-5 ${isDark ? 'border-blue-500/20 bg-blue-500/5' : 'border-blue-200 bg-blue-50/50'}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold">{isNew ? 'New Route' : 'Edit Route'}</h3>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField label="Route Name" value={name} onChange={setName} isDark={isDark} placeholder="e.g. 404 - Airport Express" />
        <div className="flex gap-3">
          <div className="flex-1">
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Color</label>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border-0" />
          </div>
          <InputField label="Frequency (min)" value={frequencyMinutes} onChange={setFrequencyMinutes} isDark={isDark} type="number" />
        </div>
        <InputField label="Service Start" value={serviceStart} onChange={setServiceStart} isDark={isDark} type="time" />
        <InputField label="Service End" value={serviceEnd} onChange={setServiceEnd} isDark={isDark} type="time" />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition">
          <Save size={14} /> {isNew ? 'Create Route' : 'Save Changes'}
        </button>
        <button type="button" onClick={onCancel} className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${isDark ? 'border-slate-700 text-slate-400 hover:text-white' : 'border-slate-200 text-slate-500 hover:text-slate-900'}`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/* ─────────── Stop Form ─────────── */
function StopForm({
  isDark,
  initial,
  onSave,
  onCancel,
}: {
  isDark: boolean;
  initial?: Stop;
  onSave: (stop: Stop) => void;
  onCancel: () => void;
}) {
  const isNew = !initial;
  const [name, setName] = useState(initial?.name ?? '');
  const [lat, setLat] = useState(String(initial?.location.lat ?? 17.4375));
  const [lng, setLng] = useState(String(initial?.location.lng ?? 78.4483));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      id: initial?.id ?? `s_${Date.now()}`,
      name: name.trim() || 'Unnamed Stop',
      location: { lat: Number(lat) || 0, lng: Number(lng) || 0 },
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`mb-2 rounded-xl border p-4 ${isDark ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-emerald-200 bg-emerald-50/50'}`}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <InputField label="Stop Name" value={name} onChange={setName} isDark={isDark} placeholder="e.g. Airport Terminal" />
        <InputField label="Latitude" value={lat} onChange={setLat} isDark={isDark} type="number" step="0.0001" />
        <InputField label="Longitude" value={lng} onChange={setLng} isDark={isDark} type="number" step="0.0001" />
      </div>
      <div className="mt-3 flex gap-2">
        <button type="submit" className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
          <Save size={12} /> {isNew ? 'Add Stop' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
          Cancel
        </button>
      </div>
    </form>
  );
}

/* ─────────── Bus Form ─────────── */
function BusForm({
  isDark,
  routes,
  initial,
  onSave,
  onCancel,
}: {
  isDark: boolean;
  routes: Route[];
  initial?: BusSeed;
  onSave: (bus: BusSeed) => void;
  onCancel: () => void;
}) {
  const isNew = !initial;
  const [label, setLabel] = useState(initial?.label ?? '');
  const [routeId, setRouteId] = useState(initial?.routeId ?? routes[0]?.id ?? '');
  const [occupancy, setOccupancy] = useState(String(initial?.occupancyPercent ?? 50));
  const [speed, setSpeed] = useState(String(initial?.speedKph ?? 25));
  const [status, setStatus] = useState(initial?.status ?? 'on-time');

  const selectedRoute = routes.find((r) => r.id === routeId);
  const maxStopIndex = (selectedRoute?.stops.length ?? 2) - 1;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      id: initial?.id ?? `bus_${Date.now()}`,
      label: label.trim() || `TT-${Date.now() % 1000}`,
      routeId,
      fromStopIndex: initial?.fromStopIndex ?? 0,
      toStopIndex: initial?.toStopIndex ?? Math.min(1, maxStopIndex),
      progress: initial?.progress ?? 0,
      occupancyPercent: Math.min(98, Math.max(5, Number(occupancy) || 50)),
      status: status as any,
      speedKph: Math.min(60, Math.max(5, Number(speed) || 25)),
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-[1.5rem] border p-5 ${isDark ? 'border-blue-500/20 bg-blue-500/5' : 'border-blue-200 bg-blue-50/50'}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold">{isNew ? 'Add New Bus' : 'Edit Bus'}</h3>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <InputField label="Bus Label" value={label} onChange={setLabel} isDark={isDark} placeholder="e.g. TT-404A" />
        <div>
          <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Assign Route</label>
          <select
            value={routeId}
            onChange={(e) => setRouteId(e.target.value)}
            className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${
              isDark ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>
        <InputField label="Occupancy (%)" value={occupancy} onChange={setOccupancy} isDark={isDark} type="number" />
        <InputField label="Speed (km/h)" value={speed} onChange={setSpeed} isDark={isDark} type="number" />
        <div>
          <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${
              isDark ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <option value="on-time">On Time</option>
            <option value="delayed">Delayed</option>
            <option value="boarding">Boarding</option>
          </select>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition">
          <Save size={14} /> {isNew ? 'Add Bus' : 'Save Changes'}
        </button>
        <button type="button" onClick={onCancel} className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${isDark ? 'border-slate-700 text-slate-400 hover:text-white' : 'border-slate-200 text-slate-500 hover:text-slate-900'}`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/* ─────────── Shared Sub-components ─────────── */
function BusCard({
  bus,
  route,
  isDark,
  onEdit,
  onDelete,
}: {
  bus: BusSeed;
  route?: Route;
  isDark: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const statusColors: Record<string, string> = {
    'on-time': 'bg-emerald-100 text-emerald-700',
    delayed: 'bg-rose-100 text-rose-700',
    boarding: 'bg-amber-100 text-amber-700',
  };

  return (
    <div
      className={`rounded-xl border p-4 transition-all hover:shadow-md ${
        isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-white/80'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>{bus.label}</span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusColors[bus.status] ?? 'bg-slate-100 text-slate-600'}`}>
          {bus.status}
        </span>
      </div>
      {route && (
        <div className={`flex items-center gap-1.5 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: route.color }} />
          {route.name}
        </div>
      )}
      <div className={`mt-2 grid grid-cols-2 gap-2 text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
        <span>Occupancy: {bus.occupancyPercent}%</span>
        <span>Speed: {bus.speedKph} km/h</span>
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={onEdit} className="flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-600 hover:bg-blue-100 transition">
          <Pencil size={11} /> Edit
        </button>
        <button onClick={onDelete} className="flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 transition">
          <Trash2 size={11} /> Delete
        </button>
      </div>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  isDark,
  placeholder,
  type = 'text',
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  isDark: boolean;
  placeholder?: string;
  type?: string;
  step?: string;
}) {
  return (
    <div>
      <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{label}</label>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all focus:ring-2 ${
          isDark
            ? 'border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500/10'
            : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500/10'
        }`}
      />
    </div>
  );
}

function IconButton({
  icon,
  onClick,
  isDark,
  danger,
  size = 'md',
  disabled,
}: {
  icon: React.ReactNode;
  onClick: () => void;
  isDark: boolean;
  danger?: boolean;
  size?: 'sm' | 'md';
  disabled?: boolean;
}) {
  const sizeClasses = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center rounded-lg border transition-all hover:scale-105 disabled:opacity-30 disabled:cursor-not-allowed ${sizeClasses} ${
        danger
          ? 'border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100'
          : isDark
            ? 'border-slate-700 bg-slate-800 text-slate-400 hover:text-white'
            : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
      }`}
    >
      {icon}
    </button>
  );
}

function StatBlock({
  label,
  value,
  icon,
  isDark,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  isDark: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${
        isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'
      }`}
    >
      <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
        {icon}
        {label}
      </div>
      <div className={`mt-2 text-3xl font-black ${isDark ? 'text-white' : 'text-slate-950'}`}>{value}</div>
    </div>
  );
}
