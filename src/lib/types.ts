export type Department =
  | "Engineering"
  | "Design"
  | "Product"
  | "Marketing"
  | "People"
  | "Operations";

export interface Employee {
  id: string;
  name: string;
  email: string;
  department: Department;
  title: string;
}

export interface Seat {
  id: string;
  label: string;
  row: number;
  col: number;
  zone: string;
  /** When true, cell is a corridor / non-seat */
  isWalkway?: boolean;
}

export interface Assignment {
  seatId: string;
  employeeId: string;
}

export interface SeatingState {
  employees: Employee[];
  seats: Seat[];
  assignments: Assignment[];
}

export type AiAction =
  | {
      type: "assign";
      employeeId: string;
      seatId: string;
      reason: string;
    }
  | {
      type: "unassign";
      employeeId: string;
      reason: string;
    }
  | {
      type: "swap";
      employeeIdA: string;
      employeeIdB: string;
      reason: string;
    };

export interface AiResponse {
  message: string;
  actions: AiAction[];
}
