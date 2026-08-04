/**
 * Quick sanity checks for seating helpers (run: npx tsx scripts/smoke-test.ts)
 */
import { createInitialState } from "../src/lib/seed";
import {
  applyAiActions,
  assignEmployee,
  getAssignmentForEmployee,
  getOccupant,
  getSeatByLabel,
  swapEmployees,
  unassignEmployee,
} from "../src/lib/seating";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

let state = createInitialState();
assert(state.employees.length === 12, "12 employees");
assert(state.seats.filter((s) => !s.isWalkway).length === 42, "42 seats");
assert(getSeatByLabel(state, "c2")?.label === "C2", "seat label lookup");

state = assignEmployee(state, "e1", getSeatByLabel(state, "C2")!.id);
assert(getOccupant(state, getSeatByLabel(state, "C2")!.id)?.id === "e1", "assign");

state = swapEmployees(state, "e1", "e2");
assert(getAssignmentForEmployee(state, "e1")?.seatId !== undefined, "swap keeps e1 seated");

state = unassignEmployee(state, "e1");
assert(!getAssignmentForEmployee(state, "e1"), "unassign");

state = createInitialState();
state = applyAiActions(state, [
  {
    type: "assign",
    employeeId: "e3",
    seatId: getSeatByLabel(state, "F7")!.id,
    reason: "test",
  },
]);
assert(getOccupant(state, getSeatByLabel(state, "F7")!.id)?.id === "e3", "ai apply");

console.log("smoke-test: all seating checks passed");
