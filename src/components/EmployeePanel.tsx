"use client";

import {
  DEPARTMENT_COLORS,
  getAssignmentForEmployee,
  getSeatById,
  getUnassignedEmployees,
} from "@/lib/seating";
import { useSeating } from "@/lib/store";
import { useMemo, useState } from "react";

export function EmployeePanel() {
  const {
    state,
    selectedEmployeeId,
    selectedSeatId,
    setSelectedEmployeeId,
    setSelectedSeatId,
    assign,
    unassign,
  } = useSeating();
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  const departments = useMemo(
    () => [...new Set(state.employees.map((e) => e.department))].sort(),
    [state.employees]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.employees.filter((e) => {
      if (deptFilter !== "all" && e.department !== deptFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q)
      );
    });
  }, [state.employees, query, deptFilter]);

  const unassigned = getUnassignedEmployees(state);

  const handleEmployeeClick = (employeeId: string) => {
    if (selectedSeatId) {
      assign(employeeId, selectedSeatId);
      setSelectedEmployeeId(employeeId);
      return;
    }
    setSelectedEmployeeId(
      selectedEmployeeId === employeeId ? null : employeeId
    );
  };

  return (
    <section className="side-panel" aria-label="Employees">
      <div className="panel-heading">
        <div>
          <h2>People</h2>
          <p>
            {state.assignments.length} seated · {unassigned.length} unassigned
          </p>
        </div>
      </div>

      <div className="people-controls">
        <input
          type="search"
          placeholder="Search name, title, email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field"
          aria-label="Search employees"
        />
        <select
          className="field"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
        >
          <option value="all">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {selectedSeatId && (
        <p className="hint">
          Seat selected — click an employee to assign them there.
        </p>
      )}
      {selectedEmployeeId && !selectedSeatId && (
        <p className="hint">
          Employee selected — click an empty or occupied seat to place them.
        </p>
      )}

      <ul className="people-list">
        {filtered.map((employee) => {
          const assignment = getAssignmentForEmployee(state, employee.id);
          const seat = assignment
            ? getSeatById(state, assignment.seatId)
            : undefined;
          const selected = selectedEmployeeId === employee.id;
          const color = DEPARTMENT_COLORS[employee.department];

          return (
            <li key={employee.id}>
              <button
                type="button"
                className={`person-row ${selected ? "person-selected" : ""}`}
                onClick={() => handleEmployeeClick(employee.id)}
              >
                <span
                  className="person-avatar"
                  style={{ background: color }}
                  aria-hidden
                >
                  {employee.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <span className="person-meta">
                  <span className="person-name">{employee.name}</span>
                  <span className="person-sub">
                    {employee.department} · {employee.title}
                  </span>
                </span>
                <span className="person-seat">
                  {seat ? seat.label : "—"}
                </span>
              </button>
              {selected && assignment && (
                <button
                  type="button"
                  className="ghost-btn unassign-btn"
                  onClick={() => {
                    unassign(employee.id);
                    setSelectedSeatId(null);
                  }}
                >
                  Unassign from {seat?.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
