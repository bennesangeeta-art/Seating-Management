import type {
  AiAction,
  Assignment,
  Employee,
  Seat,
  SeatingState,
} from "./types";

export function getEmployeeById(
  state: SeatingState,
  id: string
): Employee | undefined {
  return state.employees.find((e) => e.id === id);
}

export function getSeatById(state: SeatingState, id: string): Seat | undefined {
  return state.seats.find((s) => s.id === id);
}

export function getSeatByLabel(
  state: SeatingState,
  label: string
): Seat | undefined {
  const normalized = label.trim().toUpperCase();
  return state.seats.find(
    (s) => !s.isWalkway && s.label.toUpperCase() === normalized
  );
}

export function findEmployee(
  state: SeatingState,
  query: string
): Employee | undefined {
  const q = query.trim().toLowerCase();
  return state.employees.find(
    (e) =>
      e.id.toLowerCase() === q ||
      e.name.toLowerCase() === q ||
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase() === q
  );
}

export function getAssignmentForSeat(
  state: SeatingState,
  seatId: string
): Assignment | undefined {
  return state.assignments.find((a) => a.seatId === seatId);
}

export function getAssignmentForEmployee(
  state: SeatingState,
  employeeId: string
): Assignment | undefined {
  return state.assignments.find((a) => a.employeeId === employeeId);
}

export function getOccupant(
  state: SeatingState,
  seatId: string
): Employee | undefined {
  const assignment = getAssignmentForSeat(state, seatId);
  if (!assignment) return undefined;
  return getEmployeeById(state, assignment.employeeId);
}

export function getUnassignedEmployees(state: SeatingState): Employee[] {
  const seated = new Set(state.assignments.map((a) => a.employeeId));
  return state.employees.filter((e) => !seated.has(e.id));
}

export function assignEmployee(
  state: SeatingState,
  employeeId: string,
  seatId: string
): SeatingState {
  const seat = getSeatById(state, seatId);
  if (!seat || seat.isWalkway) return state;
  if (!getEmployeeById(state, employeeId)) return state;

  const withoutEmployee = state.assignments.filter(
    (a) => a.employeeId !== employeeId && a.seatId !== seatId
  );

  return {
    ...state,
    assignments: [...withoutEmployee, { employeeId, seatId }],
  };
}

export function unassignEmployee(
  state: SeatingState,
  employeeId: string
): SeatingState {
  return {
    ...state,
    assignments: state.assignments.filter((a) => a.employeeId !== employeeId),
  };
}

export function swapEmployees(
  state: SeatingState,
  employeeIdA: string,
  employeeIdB: string
): SeatingState {
  const a = getAssignmentForEmployee(state, employeeIdA);
  const b = getAssignmentForEmployee(state, employeeIdB);
  if (!a && !b) return state;

  let next = state.assignments.filter(
    (x) => x.employeeId !== employeeIdA && x.employeeId !== employeeIdB
  );

  if (a && b) {
    next = [
      ...next,
      { employeeId: employeeIdA, seatId: b.seatId },
      { employeeId: employeeIdB, seatId: a.seatId },
    ];
  } else if (a && !b) {
    next = [...next, { employeeId: employeeIdB, seatId: a.seatId }];
  } else if (!a && b) {
    next = [...next, { employeeId: employeeIdA, seatId: b.seatId }];
  }

  return { ...state, assignments: next };
}

export function applyAiActions(
  state: SeatingState,
  actions: AiAction[]
): SeatingState {
  return actions.reduce((current, action) => {
    switch (action.type) {
      case "assign":
        return assignEmployee(current, action.employeeId, action.seatId);
      case "unassign":
        return unassignEmployee(current, action.employeeId);
      case "swap":
        return swapEmployees(current, action.employeeIdA, action.employeeIdB);
      default:
        return current;
    }
  }, state);
}

export function buildAiContext(state: SeatingState): string {
  const lines: string[] = [];
  lines.push("Employees:");
  for (const e of state.employees) {
    const assignment = getAssignmentForEmployee(state, e.id);
    const seat = assignment
      ? getSeatById(state, assignment.seatId)?.label
      : "UNASSIGNED";
    lines.push(
      `- id=${e.id} | ${e.name} | ${e.department} | ${e.title} | seat=${seat}`
    );
  }

  lines.push("\nAvailable seats (label → id):");
  for (const s of state.seats.filter((x) => !x.isWalkway)) {
    const occupant = getOccupant(state, s.id);
    lines.push(
      `- ${s.label} (${s.id}, ${s.zone}) → ${occupant ? occupant.name : "empty"}`
    );
  }

  return lines.join("\n");
}

export const DEPARTMENT_COLORS: Record<string, string> = {
  Engineering: "#1d6b5c",
  Design: "#b45309",
  Product: "#1e4d8c",
  Marketing: "#9f1239",
  People: "#6b21a8",
  Operations: "#3f6212",
};
