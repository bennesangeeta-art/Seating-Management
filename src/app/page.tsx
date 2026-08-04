"use client";

import { AiAssistant } from "@/components/AiAssistant";
import { AppHeader } from "@/components/AppHeader";
import { EmployeePanel } from "@/components/EmployeePanel";
import { FloorPlan } from "@/components/FloorPlan";
import { SeatingProvider, useSeating } from "@/lib/store";

function Dashboard() {
  const { hydrated } = useSeating();

  if (!hydrated) {
    return (
      <div className="loading-shell">
        <p className="brand">Harbor</p>
        <p>Loading seating map…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">
        <FloorPlan />
        <div className="right-column">
          <EmployeePanel />
          <AiAssistant />
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <SeatingProvider>
      <Dashboard />
    </SeatingProvider>
  );
}
