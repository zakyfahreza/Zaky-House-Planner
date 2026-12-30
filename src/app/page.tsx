import { Suspense } from "react";
import { connection } from "next/server";
import { PlannerApp } from "@/components/PlannerApp";
import { createDemoSnapshot } from "@/lib/demo-data";
import { getCurrentMonthKey, getTodayDateString } from "@/lib/format";
import { loadSupabaseSnapshotWithClient } from "@/lib/planner-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PlannerSnapshot } from "@/types/planner";

async function PlannerLoader() {
  await connection();
  const monthKey = getCurrentMonthKey();
  const todayStr = getTodayDateString();

  let initialSnapshot: PlannerSnapshot | null = null;
  if (isSupabaseConfigured()) {
    try {
      const serverSupabase = await createSupabaseServerClient();
      if (serverSupabase) {
        initialSnapshot = await loadSupabaseSnapshotWithClient(
          serverSupabase,
          monthKey
        );
      }
    } catch {
      initialSnapshot = null;
    }
  } else {
    initialSnapshot = createDemoSnapshot(monthKey, todayStr);
  }

  return (
    <PlannerApp
      initialMonthKey={monthKey}
      initialSnapshot={initialSnapshot}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <PlannerLoader />
    </Suspense>
  );
}
