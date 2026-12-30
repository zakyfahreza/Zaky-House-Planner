import type {
  AggregatedGroceryItem,
  GroceryCycle,
  MealPlanItem,
} from "@/types/planner";

export function getCycleKey(cycle: GroceryCycle): string {
  if (cycle.type === "today") return `day-${cycle.day}`;
  if (cycle.type === "3day") return `3day-${cycle.startDay}`;
  return `5day-${cycle.startDay}`;
}

export function getCycleDayRange(cycle: GroceryCycle): [number, number] {
  if (cycle.type === "today") return [cycle.day, cycle.day];
  if (cycle.type === "3day") {
    return [cycle.startDay, Math.min(30, cycle.startDay + 2)];
  }
  return [cycle.startDay, Math.min(30, cycle.startDay + 4)];
}

export function getCycleLabel(cycle: GroceryCycle): string {
  const [start, end] = getCycleDayRange(cycle);
  if (start === end) return `Hari ke-${start}`;
  return `Hari ${start} – ${end}`;
}

export function aggregateGroceriesForCycle(
  mealPlans: MealPlanItem[],
  cycle: GroceryCycle,
  checkedMap: Record<string, boolean>
): AggregatedGroceryItem[] {
  const [startDay, endDay] = getCycleDayRange(cycle);
  const cycleKey = getCycleKey(cycle);

  const scopedMeals = mealPlans.filter(
    (m) => m.day_number >= startDay && m.day_number <= endDay
  );

  const map = new Map<string, AggregatedGroceryItem>();

  for (const meal of scopedMeals) {
    for (const ing of meal.ingredients) {
      const normName = ing.name.trim().toLowerCase();
      const normUnit = ing.unit.trim().toLowerCase();
      const itemKey = `${normName}__${normUnit}`;
      const fullCheckKey = `${cycleKey}::${itemKey}`;

      const existing = map.get(itemKey);
      if (existing) {
        existing.total_qty = Number((existing.total_qty + ing.qty).toFixed(2));
        existing.est_price += ing.est_price;
        if (!existing.used_in_dishes.includes(meal.dish_title)) {
          existing.used_in_dishes.push(meal.dish_title);
        }
      } else {
        map.set(itemKey, {
          item_key: itemKey,
          name: ing.name.trim(),
          total_qty: ing.qty,
          unit: ing.unit.trim(),
          category: ing.category,
          est_price: ing.est_price,
          is_checked: Boolean(checkedMap[fullCheckKey]),
          used_in_dishes: [meal.dish_title],
        });
      }
    }
  }

  const order: Record<string, number> = { lauk: 1, sayur: 2, bumbu: 3 };
  return Array.from(map.values()).sort((a, b) => {
    const catDiff = (order[a.category] ?? 9) - (order[b.category] ?? 9);
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name, "id");
  });
}

export function formatGroceryWhatsAppText(
  items: AggregatedGroceryItem[],
  label: string
): string {
  const groups: Array<{ key: "lauk" | "sayur" | "bumbu"; title: string }> = [
    { key: "lauk", title: "Lauk Protein" },
    { key: "sayur", title: "Sayuran Segar" },
    { key: "bumbu", title: "Bumbu & Pelengkap" },
  ];

  const lines: string[] = [`*Daftar Belanja Tukang Sayur (${label})*`, ""];

  for (const g of groups) {
    const filtered = items.filter((i) => i.category === g.key);
    if (filtered.length === 0) continue;
    lines.push(`*${g.title}:*`);
    for (const item of filtered) {
      const mark = item.is_checked ? "[x]" : "[ ]";
      lines.push(`${mark} ${item.name} — ${item.total_qty} ${item.unit}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}
