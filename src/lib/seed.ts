import type { Employee, Seat, Assignment, SeatingState } from "./types";

export const EMPLOYEES: Employee[] = [
  {
    id: "e1",
    name: "Ava Chen",
    email: "ava.chen@harbor.co",
    department: "Engineering",
    title: "Staff Engineer",
  },
  {
    id: "e2",
    name: "Marcus Webb",
    email: "marcus.webb@harbor.co",
    department: "Engineering",
    title: "Frontend Engineer",
  },
  {
    id: "e3",
    name: "Priya Nair",
    email: "priya.nair@harbor.co",
    department: "Design",
    title: "Product Designer",
  },
  {
    id: "e4",
    name: "Jordan Lee",
    email: "jordan.lee@harbor.co",
    department: "Product",
    title: "Product Manager",
  },
  {
    id: "e5",
    name: "Sofia Alvarez",
    email: "sofia.alvarez@harbor.co",
    department: "Marketing",
    title: "Brand Lead",
  },
  {
    id: "e6",
    name: "Noah Kim",
    email: "noah.kim@harbor.co",
    department: "Engineering",
    title: "Backend Engineer",
  },
  {
    id: "e7",
    name: "Elena Rossi",
    email: "elena.rossi@harbor.co",
    department: "Design",
    title: "Design Manager",
  },
  {
    id: "e8",
    name: "Chris Patel",
    email: "chris.patel@harbor.co",
    department: "People",
    title: "People Partner",
  },
  {
    id: "e9",
    name: "Maya Brooks",
    email: "maya.brooks@harbor.co",
    department: "Operations",
    title: "Office Manager",
  },
  {
    id: "e10",
    name: "Liam Okafor",
    email: "liam.okafor@harbor.co",
    department: "Engineering",
    title: "DevOps Engineer",
  },
  {
    id: "e11",
    name: "Hannah Park",
    email: "hannah.park@harbor.co",
    department: "Product",
    title: "Product Analyst",
  },
  {
    id: "e12",
    name: "Diego Santos",
    email: "diego.santos@harbor.co",
    department: "Marketing",
    title: "Growth Marketer",
  },
];

/** 6 rows × 8 cols; column 3 is a corridor walkway */
function buildSeats(): Seat[] {
  const seats: Seat[] = [];
  const rows = 6;
  const cols = 8;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const isWalkway = col === 3;
      const zone = row < 3 ? "North Wing" : "South Wing";
      const rowLabel = String.fromCharCode(65 + row); // A–F
      const seatNum = col < 3 ? col + 1 : col; // skip walkway in numbering visually via label
      const label = isWalkway ? "" : `${rowLabel}${seatNum}`;

      seats.push({
        id: `s-${row}-${col}`,
        label: isWalkway ? `W${row + 1}` : label,
        row,
        col,
        zone,
        isWalkway,
      });
    }
  }

  return seats;
}

export const SEATS = buildSeats();

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  { seatId: "s-0-0", employeeId: "e1" },
  { seatId: "s-0-1", employeeId: "e2" },
  { seatId: "s-0-2", employeeId: "e6" },
  { seatId: "s-1-0", employeeId: "e10" },
  { seatId: "s-1-4", employeeId: "e3" },
  { seatId: "s-1-5", employeeId: "e7" },
  { seatId: "s-2-4", employeeId: "e4" },
  { seatId: "s-2-5", employeeId: "e11" },
  { seatId: "s-3-0", employeeId: "e5" },
  { seatId: "s-3-1", employeeId: "e12" },
  { seatId: "s-4-4", employeeId: "e8" },
  { seatId: "s-5-0", employeeId: "e9" },
];

export function createInitialState(): SeatingState {
  return {
    employees: EMPLOYEES,
    seats: SEATS,
    assignments: INITIAL_ASSIGNMENTS,
  };
}
