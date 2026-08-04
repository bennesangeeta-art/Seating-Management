"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createInitialState } from "./seed";
import {
  applyAiActions,
  assignEmployee,
  swapEmployees,
  unassignEmployee,
} from "./seating";
import type { AiAction, SeatingState } from "./types";

const STORAGE_KEY = "harbor-seating-v1";

function readStoredState(): SeatingState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SeatingState;
    if (parsed?.employees && parsed?.seats && parsed?.assignments) {
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return null;
}

interface SeatingContextValue {
  state: SeatingState;
  selectedSeatId: string | null;
  selectedEmployeeId: string | null;
  setSelectedSeatId: (id: string | null) => void;
  setSelectedEmployeeId: (id: string | null) => void;
  assign: (employeeId: string, seatId: string) => void;
  unassign: (employeeId: string) => void;
  swap: (employeeIdA: string, employeeIdB: string) => void;
  applyActions: (actions: AiAction[]) => void;
  reset: () => void;
  hydrated: boolean;
}

const SeatingContext = createContext<SeatingContextValue | null>(null);

export function SeatingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SeatingState>(createInitialState);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Defer so hydration reads do not setState synchronously in the effect body
    const id = window.setTimeout(() => {
      if (cancelled) return;
      const stored = readStoredState();
      if (stored) setState(stored);
      setHydrated(true);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const assign = useCallback((employeeId: string, seatId: string) => {
    setState((prev) => assignEmployee(prev, employeeId, seatId));
  }, []);

  const unassign = useCallback((employeeId: string) => {
    setState((prev) => unassignEmployee(prev, employeeId));
  }, []);

  const swap = useCallback((employeeIdA: string, employeeIdB: string) => {
    setState((prev) => swapEmployees(prev, employeeIdA, employeeIdB));
  }, []);

  const applyActions = useCallback((actions: AiAction[]) => {
    setState((prev) => applyAiActions(prev, actions));
  }, []);

  const reset = useCallback(() => {
    setState(createInitialState());
    setSelectedSeatId(null);
    setSelectedEmployeeId(null);
  }, []);

  const value = useMemo(
    () => ({
      state,
      selectedSeatId,
      selectedEmployeeId,
      setSelectedSeatId,
      setSelectedEmployeeId,
      assign,
      unassign,
      swap,
      applyActions,
      reset,
      hydrated,
    }),
    [
      state,
      selectedSeatId,
      selectedEmployeeId,
      assign,
      unassign,
      swap,
      applyActions,
      reset,
      hydrated,
    ]
  );

  return (
    <SeatingContext.Provider value={value}>{children}</SeatingContext.Provider>
  );
}

export function useSeating() {
  const ctx = useContext(SeatingContext);
  if (!ctx) throw new Error("useSeating must be used within SeatingProvider");
  return ctx;
}
