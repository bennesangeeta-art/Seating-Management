"use client";

import { DEPARTMENT_COLORS, getOccupant } from "@/lib/seating";
import { useSeating } from "@/lib/store";
import type { Seat } from "@/lib/types";

function SeatCell({ seat }: { seat: Seat }) {
  const {
    state,
    selectedSeatId,
    selectedEmployeeId,
    setSelectedSeatId,
    setSelectedEmployeeId,
    assign,
  } = useSeating();

  if (seat.isWalkway) {
    return (
      <div
        className="seat-walkway"
        aria-hidden
        title="Corridor"
      />
    );
  }

  const occupant = getOccupant(state, seat.id);
  const isSelected = selectedSeatId === seat.id;
  const color = occupant
    ? DEPARTMENT_COLORS[occupant.department] ?? "#334155"
    : undefined;

  const handleClick = () => {
    if (selectedEmployeeId && !occupant) {
      assign(selectedEmployeeId, seat.id);
      setSelectedEmployeeId(null);
      setSelectedSeatId(seat.id);
      return;
    }
    if (selectedEmployeeId && occupant) {
      assign(selectedEmployeeId, seat.id);
      setSelectedEmployeeId(null);
      setSelectedSeatId(seat.id);
      return;
    }
    setSelectedSeatId(isSelected ? null : seat.id);
    if (occupant) setSelectedEmployeeId(occupant.id);
    else setSelectedEmployeeId(null);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`seat-cell ${occupant ? "seat-occupied" : "seat-empty"} ${
        isSelected ? "seat-selected" : ""
      }`}
      style={
        occupant
          ? {
              borderColor: color,
              background: `color-mix(in srgb, ${color} 18%, white)`,
            }
          : undefined
      }
      aria-label={
        occupant
          ? `Seat ${seat.label}, occupied by ${occupant.name}`
          : `Seat ${seat.label}, empty`
      }
    >
      <span className="seat-label">{seat.label}</span>
      {occupant ? (
        <span className="seat-name" style={{ color }}>
          {occupant.name.split(" ")[0]}
        </span>
      ) : (
        <span className="seat-name seat-name-empty">Open</span>
      )}
    </button>
  );
}

export function FloorPlan() {
  const { state } = useSeating();
  const maxRow = Math.max(...state.seats.map((s) => s.row));
  const maxCol = Math.max(...state.seats.map((s) => s.col));

  const grid: (Seat | null)[][] = Array.from({ length: maxRow + 1 }, () =>
    Array.from({ length: maxCol + 1 }, () => null)
  );
  for (const seat of state.seats) {
    grid[seat.row][seat.col] = seat;
  }

  return (
    <section className="floor-panel" aria-label="Office floor plan">
      <div className="panel-heading">
        <div>
          <h2>Floor plan</h2>
          <p>North &amp; South wings · click a seat to select or assign</p>
        </div>
        <div className="zone-chips">
          <span className="zone-chip">North Wing</span>
          <span className="zone-chip zone-chip-south">South Wing</span>
        </div>
      </div>

      <div className="floor-stage">
        <div className="floor-window" aria-hidden>
          Window wall
        </div>
        <div
          className="seat-grid"
          style={{
            gridTemplateColumns: `repeat(${maxCol + 1}, minmax(0, 1fr))`,
          }}
        >
          {grid.flatMap((row, ri) =>
            row.map((seat, ci) =>
              seat ? (
                <SeatCell key={seat.id} seat={seat} />
              ) : (
                <div key={`empty-${ri}-${ci}`} />
              )
            )
          )}
        </div>
        <div className="floor-legend" aria-hidden>
          <span className="legend-item">
            <i className="legend-swatch legend-empty" /> Empty
          </span>
          <span className="legend-item">
            <i className="legend-swatch legend-corridor" /> Corridor
          </span>
          <span className="legend-item">Colored = occupied by department</span>
        </div>
      </div>
    </section>
  );
}
