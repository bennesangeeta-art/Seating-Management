"use client";

import { DEPARTMENT_COLORS } from "@/lib/seating";
import { useSeating } from "@/lib/store";

export function AppHeader() {
  const { reset, state } = useSeating();
  const seated = state.assignments.length;
  const totalSeats = state.seats.filter((s) => !s.isWalkway).length;

  return (
    <header className="app-header">
      <div className="brand-block">
        <p className="brand">Harbor</p>
        <h1>Seating</h1>
      </div>
      <div className="header-meta">
        <p className="occupancy">
          {seated}/{totalSeats} seats filled
        </p>
        <div className="dept-legend" aria-label="Department colors">
          {Object.entries(DEPARTMENT_COLORS).map(([dept, color]) => (
            <span key={dept} className="dept-dot" title={dept}>
              <i style={{ background: color }} />
              {dept}
            </span>
          ))}
        </div>
        <button type="button" className="ghost-btn" onClick={reset}>
          Reset layout
        </button>
      </div>
    </header>
  );
}
