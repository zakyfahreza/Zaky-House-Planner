import type {
  GroceryCategory,
  MealPlanItem,
  RecipeIngredient,
} from "@/types/planner";

export const INGREDIENT_PRICES_STORAGE_KEY =
  "zaky_planner_ingredient_prices_v1";

export interface IngredientCatalogEntry {
  itemKey: string;
  name: string;
  unit: string;
  category: GroceryCategory;
  defaultUnitPrice: number;
  activeUnitPrice: number;
  isCustom: boolean;
  isModified: boolean;
}

export interface IngredientOverrideConfig {
  name?: string;
  unit?: string;
  category?: GroceryCategory;
  unitPrice?: number;
  deleted?: boolean;
}

export interface CustomIngredientItem {
  itemKey: string;
  name: string;
  unit: string;
  category: GroceryCategory;
  unitPrice: number;
}

export interface IngredientPriceSettings {
  overrides: Record<string, IngredientOverrideConfig>;
  customItems: CustomIngredientItem[];
}

export const EMPTY_INGREDIENT_SETTINGS: IngredientPriceSettings = {
  overrides: {},
  customItems: [],
};

export function getIngredientPriceKey(name: string, unit: string): string {
  return `${name.trim().toLowerCase()}__${unit.trim().toLowerCase()}`;
}

function isGroceryCategory(val: unknown): val is GroceryCategory {
  return val === "lauk" || val === "sayur" || val === "bumbu";
}

export function loadStoredIngredientSettings(): IngredientPriceSettings {
  if (typeof window === "undefined") return EMPTY_INGREDIENT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(INGREDIENT_PRICES_STORAGE_KEY);
    if (!raw) return EMPTY_INGREDIENT_SETTINGS;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return EMPTY_INGREDIENT_SETTINGS;

    const record = parsed as Record<string, unknown>;

    // Bentuk baru: { overrides, customItems }
    if ("overrides" in record || "customItems" in record) {
      const overrides: Record<string, IngredientOverrideConfig> = {};
      if (record.overrides && typeof record.overrides === "object") {
        for (const [k, val] of Object.entries(
          record.overrides as Record<string, unknown>
        )) {
          if (!val || typeof val !== "object") continue;
          const v = val as Record<string, unknown>;
          const ov: IngredientOverrideConfig = {};
          if (typeof v.name === "string" && v.name.trim()) {
            ov.name = v.name.trim();
          }
          if (typeof v.unit === "string" && v.unit.trim()) {
            ov.unit = v.unit.trim();
          }
          if (isGroceryCategory(v.category)) {
            ov.category = v.category;
          }
          if (
            typeof v.unitPrice === "number" &&
            Number.isFinite(v.unitPrice) &&
            v.unitPrice >= 0
          ) {
            ov.unitPrice = Math.round(v.unitPrice);
          }
          if (v.deleted === true) {
            ov.deleted = true;
          }
          overrides[k] = ov;
        }
      }

      const customItems: CustomIngredientItem[] = [];
      if (Array.isArray(record.customItems)) {
        for (const item of record.customItems) {
          if (!item || typeof item !== "object") continue;
          const c = item as Record<string, unknown>;
          if (
            typeof c.itemKey === "string" &&
            typeof c.name === "string" &&
            c.name.trim() &&
            typeof c.unit === "string" &&
            c.unit.trim() &&
            isGroceryCategory(c.category) &&
            typeof c.unitPrice === "number" &&
            Number.isFinite(c.unitPrice) &&
            c.unitPrice >= 0
          ) {
            customItems.push({
              itemKey: c.itemKey,
              name: c.name.trim(),
              unit: c.unit.trim(),
              category: c.category,
              unitPrice: Math.round(c.unitPrice),
            });
          }
        }
      }

      return { overrides, customItems };
    }

    // Migrasi dari bentuk lama: Record<string, number>
    const legacyOverrides: Record<string, IngredientOverrideConfig> = {};
    for (const [k, v] of Object.entries(record)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        legacyOverrides[k] = { unitPrice: Math.round(v) };
      }
    }
    return { overrides: legacyOverrides, customItems: [] };
  } catch {
    return EMPTY_INGREDIENT_SETTINGS;
  }
}

export function saveStoredIngredientSettings(
  settings: IngredientPriceSettings
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      INGREDIENT_PRICES_STORAGE_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Abaikan quota error
  }
}

export function buildIngredientCatalog(
  meals: Array<{ ingredients: RecipeIngredient[] }>,
  settings: IngredientPriceSettings
): IngredientCatalogEntry[] {
  const baseMap = new Map<
    string,
    {
      name: string;
      unit: string;
      category: GroceryCategory;
      totalUnitSamples: number;
      sampleCount: number;
    }
  >();

  for (const meal of meals) {
    for (const ing of meal.ingredients) {
      const key = getIngredientPriceKey(ing.name, ing.unit);
      const qty = ing.qty > 0 ? ing.qty : 1;
      const unitPrice = Math.round(ing.est_price / qty);
      const existing = baseMap.get(key);
      if (existing) {
        existing.totalUnitSamples += unitPrice;
        existing.sampleCount += 1;
      } else {
        baseMap.set(key, {
          name: ing.name.trim(),
          unit: ing.unit.trim(),
          category: ing.category,
          totalUnitSamples: unitPrice,
          sampleCount: 1,
        });
      }
    }
  }

  const entries: IngredientCatalogEntry[] = [];

  for (const [itemKey, info] of baseMap.entries()) {
    const ov = settings.overrides[itemKey];
    if (ov?.deleted) continue;

    const defaultUnitPrice = Math.round(
      info.totalUnitSamples / info.sampleCount
    );
    const activeName = ov?.name ?? info.name;
    const activeUnit = ov?.unit ?? info.unit;
    const activeCategory = ov?.category ?? info.category;
    const activeUnitPrice =
      typeof ov?.unitPrice === "number" ? ov.unitPrice : defaultUnitPrice;

    const isModified = Boolean(
      ov &&
        ((ov.name && ov.name !== info.name) ||
          (ov.unit && ov.unit !== info.unit) ||
          (ov.category && ov.category !== info.category) ||
          (typeof ov.unitPrice === "number" &&
            ov.unitPrice !== defaultUnitPrice))
    );

    entries.push({
      itemKey,
      name: activeName,
      unit: activeUnit,
      category: activeCategory,
      defaultUnitPrice,
      activeUnitPrice,
      isCustom: false,
      isModified,
    });
  }

  for (const custom of settings.customItems) {
    entries.push({
      itemKey: custom.itemKey,
      name: custom.name,
      unit: custom.unit,
      category: custom.category,
      defaultUnitPrice: custom.unitPrice,
      activeUnitPrice: custom.unitPrice,
      isCustom: true,
      isModified: false,
    });
  }

  const order: Record<GroceryCategory, number> = {
    lauk: 1,
    sayur: 2,
    bumbu: 3,
  };

  return entries.sort((a, b) => {
    const catDiff = order[a.category] - order[b.category];
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name, "id");
  });
}

export function applyIngredientSettingsToMeals(
  meals: MealPlanItem[],
  settings: IngredientPriceSettings
): MealPlanItem[] {
  if (Object.keys(settings.overrides).length === 0) return meals;

  return meals.map((meal) => {
    let changed = false;
    const nextIngredients: RecipeIngredient[] = [];

    for (const ing of meal.ingredients) {
      const key = getIngredientPriceKey(ing.name, ing.unit);
      const ov = settings.overrides[key];
      if (!ov) {
        nextIngredients.push(ing);
        continue;
      }
      if (ov.deleted) {
        changed = true;
        continue;
      }
      changed = true;
      nextIngredients.push({
        ...ing,
        name: ov.name ?? ing.name,
        unit: ov.unit ?? ing.unit,
        category: ov.category ?? ing.category,
        est_price:
          typeof ov.unitPrice === "number"
            ? Math.round(ov.unitPrice * ing.qty)
            : ing.est_price,
      });
    }

    if (!changed) return meal;

    const nextEstimatedCost = nextIngredients.reduce(
      (sum, ing) => sum + Number(ing.est_price),
      0
    );

    return {
      ...meal,
      ingredients: nextIngredients,
      estimated_cost: nextEstimatedCost,
    };
  });
}
