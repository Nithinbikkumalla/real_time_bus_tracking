import React from 'react';
import { CrowdLevel } from '../types';

interface BusSeatMapProps {
  occupancyPercent: number;
  crowdLevel: CrowdLevel;
}

export function BusSeatMap({ occupancyPercent, crowdLevel }: BusSeatMapProps) {
  // A standard bus might have about 40 seats.
  const totalSeats = 36;
  const occupiedSeatsCount = Math.round((occupancyPercent / 100) * totalSeats);
  
  // Generate seats in a 4-column layout with an aisle
  const seats = Array.from({ length: totalSeats }, (_, i) => ({
    id: i,
    isOccupied: i < occupiedSeatsCount,
  }));

  const getSeatColor = (isOccupied: boolean) => {
    if (!isOccupied) return 'bg-slate-700/30 border-slate-600/50';
    switch (crowdLevel) {
      case 'low': return 'bg-emerald-500 border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.4)]';
      case 'medium': return 'bg-amber-500 border-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.4)]';
      case 'high': return 'bg-rose-500 border-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.4)]';
      default: return 'bg-blue-500 border-blue-400';
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-4 text-xs font-bold uppercase tracking-widest text-slate-400">
        Live Seating Layout
      </div>
      <div className="relative w-full max-w-[200px] rounded-[1.5rem] border-4 border-slate-700 bg-slate-900/50 p-4 pb-8 shadow-2xl">
        {/* Driver's Area */}
        <div className="mb-6 flex justify-between border-b border-slate-700 pb-4">
          <div className="h-8 w-8 rounded-lg bg-slate-700/50" />
          <div className="h-4 w-12 rounded-full bg-blue-500/20" />
        </div>

        {/* Seats Grid */}
        <div className="grid grid-cols-5 gap-2">
          {seats.map((seat, index) => {
            const isAisle = index % 5 === 2;
            if (isAisle) return <div key={`aisle-${index}`} className="w-2" />;
            
            return (
              <div
                key={seat.id}
                className={`h-4 w-4 rounded-sm border transition-all duration-500 ${getSeatColor(seat.isOccupied)}`}
              />
            );
          })}
        </div>
        
        {/* Rear Exit */}
        <div className="absolute -bottom-2 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-slate-700" />
      </div>
      
      <div className="mt-4 flex gap-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-sm bg-slate-700" />
          Available
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-sm bg-blue-500" />
          Occupied
        </div>
      </div>
    </div>
  );
}
