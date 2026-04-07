import React from 'react';
import { Bus, Route } from '../types';

interface RouteVisualizerProps {
  route: Route;
  bus: Bus;
  sourceStopId: string | null;
  destinationStopId: string | null;
}

export function RouteVisualizer({
  route,
  bus,
  sourceStopId,
  destinationStopId,
}: RouteVisualizerProps) {
  return (
    <div className="space-y-6">
      <div className="relative px-2 pb-4 pt-10">
        <div className="absolute left-2 right-2 top-14 h-2 rounded-full bg-white/10" />
        <div
          className="absolute left-2 top-14 h-2 rounded-full opacity-90"
          style={{
            backgroundColor: route.color,
            width: `calc(${Math.max(bus.routePosition, 0.04) * 100}% - 0.5rem)`,
          }}
        />

        <div
          className="absolute top-4 z-20 -translate-x-1/2 transition-all duration-[1200ms] ease-in-out"
          style={{ left: `${bus.routePosition * 100}%` }}
        >
          <div
            className="rounded-full px-3 py-1.5 text-[10px] font-bold text-white shadow-lg"
            style={{ backgroundColor: route.color }}
          >
            {bus.label}
          </div>
          {/* Realistic Bus Icon */}
          <div className="mx-auto mt-1 flex justify-center" style={{ filter: `drop-shadow(0 2px 4px ${route.color}66)` }}>
            <svg
              width="36"
              height="24"
              viewBox="0 0 36 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="animate-pulse-subtle"
            >
              {/* Bus body */}
              <rect x="2" y="3" width="32" height="15" rx="4" fill={route.color} />
              {/* Roof */}
              <rect x="4" y="1" width="28" height="4" rx="2" fill={route.color} opacity="0.85" />
              {/* Windows */}
              <rect x="6" y="5" width="5" height="5" rx="1.2" fill="white" opacity="0.92" />
              <rect x="13" y="5" width="5" height="5" rx="1.2" fill="white" opacity="0.92" />
              <rect x="20" y="5" width="5" height="5" rx="1.2" fill="white" opacity="0.92" />
              {/* Windshield (front) */}
              <rect x="27" y="4" width="6" height="7" rx="1.5" fill="white" opacity="0.75" />
              {/* Headlights */}
              <circle cx="33" cy="14" r="1.5" fill="#facc15" />
              <circle cx="3" cy="14" r="1.2" fill="#ef4444" opacity="0.8" />
              {/* Door */}
              <rect x="10" y="12" width="3" height="5" rx="0.8" fill="white" opacity="0.35" />
              {/* Bumper / undercarriage */}
              <rect x="3" y="17" width="30" height="2" rx="1" fill={route.color} opacity="0.6" />
              {/* Wheels */}
              <circle cx="10" cy="20" r="3" fill="#1e293b" />
              <circle cx="10" cy="20" r="1.5" fill="#94a3b8" />
              <circle cx="26" cy="20" r="3" fill="#1e293b" />
              <circle cx="26" cy="20" r="1.5" fill="#94a3b8" />
            </svg>
          </div>
        </div>


        <div className="relative flex justify-between gap-3">
          {route.stops.map((stop, index) => {
            const isSource = stop.id === sourceStopId;
            const isDestination = stop.id === destinationStopId;
            const isCurrent = stop.id === bus.currentStopId;
            const isNext = stop.id === bus.nextStopId;

            return (
              <div key={stop.id} className="flex max-w-[7rem] flex-1 flex-col items-center text-center">
                <div
                  className={`z-10 h-5 w-5 rounded-full border-4 ${
                    isCurrent
                      ? 'border-white bg-slate-950'
                      : isDestination
                        ? 'border-rose-200 bg-rose-500'
                        : isSource
                          ? 'border-emerald-200 bg-emerald-500'
                          : isNext
                            ? 'border-sky-200 bg-sky-500'
                            : 'border-white/60 bg-white/30'
                  }`}
                />
                <div className="mt-10 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Stop {index + 1}
                </div>
                <div className="mt-2 text-sm text-white">{stop.name}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <LegendChip label="Source" classes="bg-emerald-500/15 text-emerald-200 ring-emerald-500/30" />
        <LegendChip label="Destination" classes="bg-rose-500/15 text-rose-200 ring-rose-500/30" />
        <LegendChip label="Current / Next Stop" classes="bg-sky-500/15 text-sky-200 ring-sky-500/30" />
      </div>
    </div>
  );
}

function LegendChip({ label, classes }: { label: string; classes: string }) {
  return (
    <div
      className={`rounded-full px-3 py-2 text-center text-xs font-semibold uppercase tracking-[0.18em] ring-1 ${classes}`}
    >
      {label}
    </div>
  );
}
