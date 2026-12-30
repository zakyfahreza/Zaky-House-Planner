import { Suspense } from "react";
import { connection } from "next/server";
import { PlannerApp } from "@/components/PlannerApp";
import { createDemoSnapshot } from "@/lib/demo-data";
import { getCurrentMonthKey, getTodayDateString } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function PlannerLoader() {
  await connection();
  const monthKey = getCurrentMonthKey();
  const todayStr = getTodayDateString();
  const initialSnapshot = isSupabaseConfigured()
    ? null
    : createDemoSnapshot(monthKey, todayStr);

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
