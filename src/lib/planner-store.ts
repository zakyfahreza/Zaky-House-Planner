import type { SupabaseClient } from "@supabase/supabase-js";
import { createDemoSnapshot } from "@/lib/demo-data";
import { formatMonthLabel, getTodayDateString } from "@/lib/format";
import {
  generate30DayMealPlan,
  mergeGorenganIntoMeal,
  type RecipeTemplate,
} from "@/lib/recipes";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AccountType,
  BillPayment,
  BudgetCategory,
  CategoryGroupType,
  FinancialAccount,
  HouseholdReminder,
  MealPlanItem,
  MemberProfile,
  PlannerSnapshot,
  ReminderCategory,
  TransactionRecord,
  TransactionType,
} from "@/types/planner";

const DEMO_STORAGE_KEY = "zaky_house_planner_demo_v1";

export function loadDemoSnapshot(monthKey: string): PlannerSnapshot {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PlannerSnapshot;
        if (!Array.isArray(parsed.reminders)) {
          parsed.reminders = createDemoSnapshot(monthKey).reminders;
        }
        if (!Array.isArray(parsed.accounts)) {
          parsed.accounts = createDemoSnapshot(monthKey).accounts;
        }
        const hasMonthMeals = parsed.mealPlans.some(
          (m) => m.plan_month === monthKey
        );
        if (!hasMonthMeals) {
          parsed.mealPlans = [
            ...parsed.mealPlans,
            ...generate30DayMealPlan(parsed.household.id, monthKey, 0),
          ];
          saveDemoSnapshot(parsed);
        }
        return parsed;
      }
    } catch {
      // Fallback to fresh demo seed
    }
  }
  const fresh = createDemoSnapshot(monthKey);
  saveDemoSnapshot(fresh);
  return fresh;
}

export function saveDemoSnapshot(snapshot: PlannerSnapshot): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function resetDemoSnapshot(monthKey: string): PlannerSnapshot {
  const fresh = createDemoSnapshot(monthKey);
  saveDemoSnapshot(fresh);
  return fresh;
}

export async function loadSupabaseSnapshotWithClient(
  supabase: SupabaseClient,
  monthKey: string
): Promise<PlannerSnapshot | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<MemberProfile>();

  if (!profile || !profile.is_active) return null;

  const householdId = profile.household_id;

  const [
    hhRes,
    membersRes,
    accRes,
    catRes,
    txRes,
    billRes,
    mealRes,
    checkRes,
    remRes,
  ] = await Promise.all([
    supabase.from("households").select("*").eq("id", householdId).single(),
    supabase
      .from("profiles")
      .select("*")
      .eq("household_id", householdId)
      .order("created_at", { ascending: true }),
    supabase
      .from("financial_accounts")
      .select("*")
      .eq("household_id", householdId)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true }),
    supabase
      .from("budget_categories")
      .select("*")
      .eq("household_id", householdId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .eq("household_id", householdId)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("bill_payments")
      .select("*")
      .eq("household_id", householdId)
      .eq("month_key", monthKey),
    supabase
      .from("meal_plans")
      .select("*")
      .eq("household_id", householdId)
      .eq("plan_month", monthKey)
      .order("day_number", { ascending: true }),
    supabase
      .from("grocery_checks")
      .select("*")
      .eq("household_id", householdId)
      .eq("plan_month", monthKey),
    supabase
      .from("household_reminders")
      .select("*")
      .eq("household_id", householdId)
      .order("reminder_date", { ascending: true }),
  ]);

  let meals = (mealRes.data ?? []) as MealPlanItem[];
  if (meals.length === 0) {
    const generated = generate30DayMealPlan(householdId, monthKey, 0);
    const toInsert = generated.map((m) => ({
      household_id: m.household_id,
      plan_month: m.plan_month,
      day_number: m.day_number,
      slot: m.slot,
      recipe_id: m.recipe_id,
      dish_title: m.dish_title,
      protein_type: m.protein_type,
      veggie_style: m.veggie_style,
      shared_base_note: m.shared_base_note,
      ingredients: m.ingredients,
      steps: m.steps,
      estimated_cost: m.estimated_cost,
      is_cooked: m.is_cooked,
    }));
    const { data: insertedMeals } = await supabase
      .from("meal_plans")
      .upsert(toInsert, { onConflict: "household_id,plan_month,day_number,slot" })
      .select("*");
    if (insertedMeals && insertedMeals.length > 0) {
      meals = insertedMeals as MealPlanItem[];
    } else {
      meals = generated;
    }
  }

  const groceryChecks: Record<string, boolean> = {};
  for (const row of checkRes.data ?? []) {
    groceryChecks[`${row.cycle_key}::${row.item_key}`] = Boolean(
      row.is_checked
    );
  }

  return {
    mode: "supabase",
    household: hhRes.data ?? {
      id: householdId,
      name: "Keluarga Kami",
      monthly_food_budget: 1350000,
    },
    currentUser: profile,
    members: (membersRes.data ?? [profile]) as MemberProfile[],
    accounts: accRes.error
      ? []
      : ((accRes.data ?? []) as FinancialAccount[]),
    categories: (catRes.data ?? []) as BudgetCategory[],
    transactions: (txRes.data ?? []) as TransactionRecord[],
    billPayments: (billRes.data ?? []) as BillPayment[],
    mealPlans: meals,
    groceryChecks,
    reminders: (remRes.data ?? []) as HouseholdReminder[],
  };
}

export async function fetchSupabaseSnapshot(
  monthKey: string
): Promise<PlannerSnapshot | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;
  return loadSupabaseSnapshotWithClient(supabase, monthKey);
}

export async function createTransactionAction(
  snapshot: PlannerSnapshot,
  input: {
    type: TransactionType;
    amount: number;
    title: string;
    category_id: string | null;
    account_id?: string | null;
    transaction_date: string;
    notes?: string;
  }
): Promise<PlannerSnapshot> {
  const cleanAmount = Math.round(input.amount);
  const newTx: TransactionRecord = {
    id: `tx-${Date.now()}`,
    household_id: snapshot.household.id,
    category_id: input.type === "income" ? null : input.category_id,
    account_id: input.account_id ?? null,
    type: input.type,
    amount: cleanAmount,
    title: input.title.trim(),
    notes: input.notes?.trim() || null,
    transaction_date: input.transaction_date || getTodayDateString(),
    created_by: snapshot.currentUser.id,
    created_by_name: snapshot.currentUser.full_name,
    created_at: new Date().toISOString(),
  };

  const accountsList = snapshot.accounts ?? [];
  const targetAcc = newTx.account_id
    ? accountsList.find((a) => a.id === newTx.account_id)
    : undefined;
  const nextAccBalance = targetAcc
    ? Number(targetAcc.balance) +
      (newTx.type === "income" ? cleanAmount : -cleanAmount)
    : null;

  const updatedAccounts = targetAcc
    ? accountsList.map((a) =>
        a.id === targetAcc.id ? { ...a, balance: nextAccBalance ?? a.balance } : a
      )
    : accountsList;

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const insertPayload: Record<string, unknown> = {
        household_id: newTx.household_id,
        category_id: newTx.category_id,
        type: newTx.type,
        amount: newTx.amount,
        title: newTx.title,
        notes: newTx.notes,
        transaction_date: newTx.transaction_date,
        created_by: newTx.created_by,
        created_by_name: newTx.created_by_name,
      };
      if (newTx.account_id) {
        insertPayload.account_id = newTx.account_id;
      }
      const { data, error } = await supabase
        .from("transactions")
        .insert(insertPayload)
        .select("*")
        .single();
      if (error) throw new Error(error.message);

      if (targetAcc && nextAccBalance !== null) {
        await supabase
          .from("financial_accounts")
          .update({ balance: nextAccBalance })
          .eq("id", targetAcc.id);
      }

      return {
        ...snapshot,
        accounts: updatedAccounts,
        transactions: [data as TransactionRecord, ...snapshot.transactions],
      };
    }
  }

  const next = {
    ...snapshot,
    accounts: updatedAccounts,
    transactions: [newTx, ...snapshot.transactions],
  };
  saveDemoSnapshot(next);
  return next;
}

export async function deleteTransactionAction(
  snapshot: PlannerSnapshot,
  txId: string
): Promise<PlannerSnapshot> {
  const existingTx = snapshot.transactions.find((t) => t.id === txId);
  const accountsList = snapshot.accounts ?? [];
  const targetAcc = existingTx?.account_id
    ? accountsList.find((a) => a.id === existingTx.account_id)
    : undefined;
  const revertedBalance =
    targetAcc && existingTx
      ? Number(targetAcc.balance) -
        (existingTx.type === "income"
          ? Number(existingTx.amount)
          : -Number(existingTx.amount))
      : null;

  const updatedAccounts = targetAcc
    ? accountsList.map((a) =>
        a.id === targetAcc.id
          ? { ...a, balance: revertedBalance ?? a.balance }
          : a
      )
    : accountsList;

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", txId);
      if (error) throw new Error(error.message);

      if (targetAcc && revertedBalance !== null) {
        await supabase
          .from("financial_accounts")
          .update({ balance: revertedBalance })
          .eq("id", targetAcc.id);
      }
    }
  }

  const next = {
    ...snapshot,
    accounts: updatedAccounts,
    transactions: snapshot.transactions.filter((t) => t.id !== txId),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function updateCategoryBudgetAction(
  snapshot: PlannerSnapshot,
  categoryId: string,
  monthlyLimit: number,
  dueDay: number | null,
  name?: string,
  groupType?: CategoryGroupType
): Promise<PlannerSnapshot> {
  const patch: {
    monthly_limit: number;
    due_day: number | null;
    name?: string;
    group_type?: CategoryGroupType;
  } = {
    monthly_limit: Math.round(monthlyLimit),
    due_day: dueDay,
  };
  if (typeof name === "string" && name.trim()) {
    patch.name = name.trim();
  }
  if (groupType) {
    patch.group_type = groupType;
  }

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("budget_categories")
        .update(patch)
        .eq("id", categoryId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    categories: snapshot.categories.map((c) =>
      c.id === categoryId ? { ...c, ...patch } : c
    ),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function addCategoryAction(
  snapshot: PlannerSnapshot,
  input: {
    name: string;
    group_type: CategoryGroupType;
    monthly_limit: number;
    due_day: number | null;
    icon: string;
    color: string;
  }
): Promise<PlannerSnapshot> {
  const sortOrder = snapshot.categories.length + 1;
  const localCat: BudgetCategory = {
    id: `cat-${Date.now()}`,
    household_id: snapshot.household.id,
    name: input.name.trim(),
    group_type: input.group_type,
    monthly_limit: Math.round(input.monthly_limit),
    due_day: input.due_day,
    icon: input.icon,
    color: input.color,
    sort_order: sortOrder,
  };

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("budget_categories")
        .insert({
          household_id: localCat.household_id,
          name: localCat.name,
          group_type: localCat.group_type,
          monthly_limit: localCat.monthly_limit,
          due_day: localCat.due_day,
          icon: localCat.icon,
          color: localCat.color,
          sort_order: localCat.sort_order,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return {
        ...snapshot,
        categories: [...snapshot.categories, data as BudgetCategory],
      };
    }
  }

  const next = {
    ...snapshot,
    categories: [...snapshot.categories, localCat],
  };
  saveDemoSnapshot(next);
  return next;
}

export async function deleteCategoryAction(
  snapshot: PlannerSnapshot,
  categoryId: string
): Promise<PlannerSnapshot> {
  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("budget_categories")
        .delete()
        .eq("id", categoryId);
      if (error) throw new Error(error.message);
    }
  }

  const next: PlannerSnapshot = {
    ...snapshot,
    categories: snapshot.categories.filter((c) => c.id !== categoryId),
    billPayments: snapshot.billPayments.filter(
      (b) => b.category_id !== categoryId
    ),
    transactions: snapshot.transactions.map((t) =>
      t.category_id === categoryId ? { ...t, category_id: null } : t
    ),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function toggleBillPaymentAction(
  snapshot: PlannerSnapshot,
  category: BudgetCategory,
  monthKey: string,
  payAmount: number
): Promise<PlannerSnapshot> {
  const existing = snapshot.billPayments.find(
    (b) => b.category_id === category.id && b.month_key === monthKey
  );
  const nextPaid = !(existing?.is_paid ?? false);
  let nextTransactions = [...snapshot.transactions];
  let linkedTxId: string | null = existing?.transaction_id ?? null;

  if (nextPaid && payAmount > 0) {
    const today = getTodayDateString();
    const txDate = today.startsWith(monthKey) ? today : `${monthKey}-01`;
    const createdSnap = await createTransactionAction(snapshot, {
      type: "expense",
      amount: payAmount,
      title: `Bayar ${category.name}`,
      category_id: category.id,
      transaction_date: txDate,
      notes: "Ditandai lunas dari Tagihan Rutin",
    });
    nextTransactions = createdSnap.transactions;
    linkedTxId = nextTransactions[0]?.id ?? null;
  } else if (!nextPaid && linkedTxId) {
    const deletedSnap = await deleteTransactionAction(
      { ...snapshot, transactions: nextTransactions },
      linkedTxId
    );
    nextTransactions = deletedSnap.transactions;
    linkedTxId = null;
  }

  const updatedBill: BillPayment = {
    id: existing?.id ?? `bp-${Date.now()}`,
    household_id: snapshot.household.id,
    category_id: category.id,
    month_key: monthKey,
    is_paid: nextPaid,
    paid_amount: nextPaid ? payAmount : 0,
    paid_at: nextPaid ? new Date().toISOString() : null,
    transaction_id: linkedTxId,
  };

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("bill_payments")
        .upsert(
          {
            household_id: updatedBill.household_id,
            category_id: updatedBill.category_id,
            month_key: updatedBill.month_key,
            is_paid: updatedBill.is_paid,
            paid_amount: updatedBill.paid_amount,
            paid_at: updatedBill.paid_at,
            transaction_id: updatedBill.transaction_id,
          },
          { onConflict: "category_id,month_key" }
        )
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      updatedBill.id = (data as BillPayment).id;
    }
  }

  const otherBills = snapshot.billPayments.filter(
    (b) => !(b.category_id === category.id && b.month_key === monthKey)
  );
  const next = {
    ...snapshot,
    transactions: nextTransactions,
    billPayments: [...otherBills, updatedBill],
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function payMultiMonthBillAction(
  snapshot: PlannerSnapshot,
  input: {
    category: BudgetCategory;
    monthKeys: string[];
    totalAmount: number;
    transactionDate: string;
    accountId?: string | null;
    notes?: string;
  }
): Promise<PlannerSnapshot> {
  const uniqueMonths = Array.from(new Set(input.monthKeys)).sort();
  if (uniqueMonths.length === 0) return snapshot;

  const monthLabels = uniqueMonths.map((mk) => formatMonthLabel(mk)).join(", ");
  const title =
    uniqueMonths.length > 1
      ? `Bayar ${input.category.name} (${uniqueMonths.length} bulan)`
      : `Bayar ${input.category.name} (${monthLabels})`;
  const resolvedNotes =
    input.notes?.trim() ||
    `Pelunasan ${uniqueMonths.length} bulan: ${monthLabels}`;

  let workingSnapshot = snapshot;
  let linkedTxId: string | null = null;
  if (input.totalAmount > 0) {
    workingSnapshot = await createTransactionAction(snapshot, {
      type: "expense",
      amount: Math.round(input.totalAmount),
      title,
      category_id: input.category.id,
      account_id: input.accountId || null,
      transaction_date: input.transactionDate,
      notes: resolvedNotes,
    });
    linkedTxId = workingSnapshot.transactions[0]?.id ?? null;
  }

  const nowIso = new Date().toISOString();
  const perMonthAmount = Math.round(
    input.totalAmount / Math.max(1, uniqueMonths.length)
  );

  const upsertedBills: BillPayment[] = uniqueMonths.map((mk) => ({
    id:
      workingSnapshot.billPayments.find(
        (b) => b.category_id === input.category.id && b.month_key === mk
      )?.id ?? `bp-${Date.now()}-${mk}`,
    household_id: workingSnapshot.household.id,
    category_id: input.category.id,
    month_key: mk,
    is_paid: true,
    paid_amount: perMonthAmount,
    paid_at: nowIso,
    transaction_id: linkedTxId,
  }));

  if (workingSnapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const payload = upsertedBills.map((b) => ({
        household_id: b.household_id,
        category_id: b.category_id,
        month_key: b.month_key,
        is_paid: b.is_paid,
        paid_amount: b.paid_amount,
        paid_at: b.paid_at,
        transaction_id: b.transaction_id,
      }));
      const { data, error } = await supabase
        .from("bill_payments")
        .upsert(payload, { onConflict: "category_id,month_key" })
        .select("*");
      if (error) throw new Error(error.message);
      if (Array.isArray(data) && data.length > 0) {
        const saved = data as BillPayment[];
        const remaining = workingSnapshot.billPayments.filter(
          (b) =>
            !(
              b.category_id === input.category.id &&
              uniqueMonths.includes(b.month_key)
            )
        );
        const next = {
          ...workingSnapshot,
          billPayments: [...remaining, ...saved],
        };
        return next;
      }
    }
  }

  const remaining = workingSnapshot.billPayments.filter(
    (b) =>
      !(
        b.category_id === input.category.id &&
        uniqueMonths.includes(b.month_key)
      )
  );
  const next = {
    ...workingSnapshot,
    billPayments: [...remaining, ...upsertedBills],
  };
  if (workingSnapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function replaceMonthMealPlansAction(
  snapshot: PlannerSnapshot,
  monthKey: string,
  newMeals: MealPlanItem[]
): Promise<PlannerSnapshot> {
  let savedMeals = newMeals;

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const payload = newMeals.map((m) => ({
        household_id: snapshot.household.id,
        plan_month: monthKey,
        day_number: m.day_number,
        slot: m.slot,
        recipe_id: m.recipe_id,
        dish_title: m.dish_title,
        protein_type: m.protein_type,
        veggie_style: m.veggie_style,
        shared_base_note: m.shared_base_note,
        ingredients: m.ingredients,
        steps: m.steps,
        estimated_cost: m.estimated_cost,
        is_cooked: m.is_cooked,
      }));
      const { data, error } = await supabase
        .from("meal_plans")
        .upsert(payload, {
          onConflict: "household_id,plan_month,day_number,slot",
        })
        .select("*");
      if (error) throw new Error(error.message);
      if (data) savedMeals = data as MealPlanItem[];
    }
  }

  const otherMonths = snapshot.mealPlans.filter(
    (m) => m.plan_month !== monthKey
  );
  const next = {
    ...snapshot,
    mealPlans: [...otherMonths, ...savedMeals],
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function swapMealRecipeAction(
  snapshot: PlannerSnapshot,
  mealId: string,
  recipe: RecipeTemplate
): Promise<PlannerSnapshot> {
  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("meal_plans")
        .update({
          recipe_id: recipe.id,
          dish_title: recipe.dish_title,
          protein_type: recipe.protein_type,
          veggie_style: recipe.veggie_style,
          ingredients: recipe.ingredients,
          steps: recipe.steps,
          estimated_cost: recipe.estimated_cost,
          is_cooked: false,
        })
        .eq("id", mealId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    mealPlans: snapshot.mealPlans.map((m) =>
      m.id === mealId
        ? {
            ...m,
            recipe_id: recipe.id,
            dish_title: recipe.dish_title,
            protein_type: recipe.protein_type,
            veggie_style: recipe.veggie_style,
            ingredients: recipe.ingredients,
            steps: recipe.steps,
            estimated_cost: recipe.estimated_cost,
            is_cooked: false,
          }
        : m
    ),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function addGorenganToMealAction(
  snapshot: PlannerSnapshot,
  mealId: string,
  gorengan: RecipeTemplate
): Promise<PlannerSnapshot> {
  const target = snapshot.mealPlans.find((m) => m.id === mealId);
  if (!target) return snapshot;
  const updatedMeal = mergeGorenganIntoMeal(target, gorengan);

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("meal_plans")
        .update({
          dish_title: updatedMeal.dish_title,
          ingredients: updatedMeal.ingredients,
          steps: updatedMeal.steps,
          estimated_cost: updatedMeal.estimated_cost,
        })
        .eq("id", mealId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    mealPlans: snapshot.mealPlans.map((m) =>
      m.id === mealId ? updatedMeal : m
    ),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function toggleMealCookedAction(
  snapshot: PlannerSnapshot,
  mealId: string
): Promise<PlannerSnapshot> {
  const target = snapshot.mealPlans.find((m) => m.id === mealId);
  if (!target) return snapshot;
  const nextCooked = !target.is_cooked;

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("meal_plans")
        .update({ is_cooked: nextCooked })
        .eq("id", mealId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    mealPlans: snapshot.mealPlans.map((m) =>
      m.id === mealId ? { ...m, is_cooked: nextCooked } : m
    ),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function toggleGroceryCheckAction(
  snapshot: PlannerSnapshot,
  monthKey: string,
  cycleKey: string,
  itemKey: string
): Promise<PlannerSnapshot> {
  const fullKey = `${cycleKey}::${itemKey}`;
  const nextChecked = !snapshot.groceryChecks[fullKey];

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase.from("grocery_checks").upsert(
        {
          household_id: snapshot.household.id,
          plan_month: monthKey,
          cycle_key: cycleKey,
          item_key: itemKey,
          is_checked: nextChecked,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "household_id,plan_month,cycle_key,item_key" }
      );
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    groceryChecks: {
      ...snapshot.groceryChecks,
      [fullKey]: nextChecked,
    },
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function createReminderAction(
  snapshot: PlannerSnapshot,
  input: {
    title: string;
    reminder_date: string;
    reminder_time?: string;
    category: ReminderCategory;
    notes?: string;
  }
): Promise<PlannerSnapshot> {
  const newRem: HouseholdReminder = {
    id: `rem-${Date.now()}`,
    household_id: snapshot.household.id,
    title: input.title.trim(),
    reminder_date: input.reminder_date || getTodayDateString(),
    reminder_time: input.reminder_time?.trim() || null,
    category: input.category,
    notes: input.notes?.trim() || null,
    is_done: false,
    created_by: snapshot.currentUser.id,
    created_by_name: snapshot.currentUser.full_name,
    created_at: new Date().toISOString(),
  };

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("household_reminders")
        .insert({
          household_id: newRem.household_id,
          title: newRem.title,
          reminder_date: newRem.reminder_date,
          reminder_time: newRem.reminder_time,
          category: newRem.category,
          notes: newRem.notes,
          is_done: false,
          created_by: newRem.created_by,
          created_by_name: newRem.created_by_name,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return {
        ...snapshot,
        reminders: [...snapshot.reminders, data as HouseholdReminder].sort((a, b) =>
          a.reminder_date.localeCompare(b.reminder_date)
        ),
      };
    }
  }

  const next = {
    ...snapshot,
    reminders: [...snapshot.reminders, newRem].sort((a, b) =>
      a.reminder_date.localeCompare(b.reminder_date)
    ),
  };
  saveDemoSnapshot(next);
  return next;
}

export async function toggleReminderDoneAction(
  snapshot: PlannerSnapshot,
  reminderId: string
): Promise<PlannerSnapshot> {
  const target = snapshot.reminders.find((r) => r.id === reminderId);
  if (!target) return snapshot;
  const nextDone = !target.is_done;

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("household_reminders")
        .update({ is_done: nextDone })
        .eq("id", reminderId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    reminders: snapshot.reminders.map((r) =>
      r.id === reminderId ? { ...r, is_done: nextDone } : r
    ),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function deleteReminderAction(
  snapshot: PlannerSnapshot,
  reminderId: string
): Promise<PlannerSnapshot> {
  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("household_reminders")
        .delete()
        .eq("id", reminderId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    reminders: snapshot.reminders.filter((r) => r.id !== reminderId),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function createAccountAction(
  snapshot: PlannerSnapshot,
  input: {
    name: string;
    account_type: AccountType;
    account_number?: string | null;
    balance: number;
    is_primary?: boolean;
    color?: string;
    notes?: string | null;
  }
): Promise<PlannerSnapshot> {
  const existing = snapshot.accounts ?? [];
  const shouldBePrimary = Boolean(input.is_primary) || existing.length === 0;
  const newAcc: FinancialAccount = {
    id: `acc-${Date.now()}`,
    household_id: snapshot.household.id,
    name: input.name.trim(),
    account_type: input.account_type,
    account_number: input.account_number?.trim() || null,
    balance: Math.round(input.balance),
    is_primary: shouldBePrimary,
    color: input.color || "#3D6B52",
    notes: input.notes?.trim() || null,
  };

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      if (shouldBePrimary && existing.length > 0) {
        await supabase
          .from("financial_accounts")
          .update({ is_primary: false })
          .eq("household_id", snapshot.household.id);
      }
      const { data, error } = await supabase
        .from("financial_accounts")
        .insert({
          household_id: newAcc.household_id,
          name: newAcc.name,
          account_type: newAcc.account_type,
          account_number: newAcc.account_number,
          balance: newAcc.balance,
          is_primary: newAcc.is_primary,
          color: newAcc.color,
          notes: newAcc.notes,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      const baseList = shouldBePrimary
        ? existing.map((a) => ({ ...a, is_primary: false }))
        : existing;
      return {
        ...snapshot,
        accounts: [...baseList, data as FinancialAccount],
      };
    }
  }

  const baseList = shouldBePrimary
    ? existing.map((a) => ({ ...a, is_primary: false }))
    : existing;
  const next = {
    ...snapshot,
    accounts: [...baseList, newAcc],
  };
  saveDemoSnapshot(next);
  return next;
}

export async function updateAccountAction(
  snapshot: PlannerSnapshot,
  accountId: string,
  updates: {
    name?: string;
    account_type?: AccountType;
    account_number?: string | null;
    balance?: number;
    is_primary?: boolean;
    notes?: string | null;
  }
): Promise<PlannerSnapshot> {
  const existing = snapshot.accounts ?? [];
  const cleanUpdates: Partial<FinancialAccount> = {};
  if (typeof updates.name === "string" && updates.name.trim()) {
    cleanUpdates.name = updates.name.trim();
  }
  if (updates.account_type) {
    cleanUpdates.account_type = updates.account_type;
  }
  if (updates.account_number !== undefined) {
    cleanUpdates.account_number = updates.account_number?.trim() || null;
  }
  if (typeof updates.balance === "number" && Number.isFinite(updates.balance)) {
    cleanUpdates.balance = Math.round(updates.balance);
  }
  if (typeof updates.is_primary === "boolean") {
    cleanUpdates.is_primary = updates.is_primary;
  }
  if (updates.notes !== undefined) {
    cleanUpdates.notes = updates.notes?.trim() || null;
  }

  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      if (cleanUpdates.is_primary) {
        await supabase
          .from("financial_accounts")
          .update({ is_primary: false })
          .eq("household_id", snapshot.household.id);
      }
      const { error } = await supabase
        .from("financial_accounts")
        .update(cleanUpdates)
        .eq("id", accountId);
      if (error) throw new Error(error.message);
    }
  }

  const next = {
    ...snapshot,
    accounts: existing.map((a) => {
      if (a.id === accountId) {
        return { ...a, ...cleanUpdates };
      }
      return cleanUpdates.is_primary ? { ...a, is_primary: false } : a;
    }),
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}

export async function deleteAccountAction(
  snapshot: PlannerSnapshot,
  accountId: string
): Promise<PlannerSnapshot> {
  const existing = snapshot.accounts ?? [];
  if (snapshot.mode === "supabase") {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase
        .from("financial_accounts")
        .delete()
        .eq("id", accountId);
      if (error) throw new Error(error.message);
    }
  }

  let remaining = existing.filter((a) => a.id !== accountId);
  if (remaining.length > 0 && !remaining.some((a) => a.is_primary)) {
    remaining = remaining.map((a, idx) =>
      idx === 0 ? { ...a, is_primary: true } : a
    );
  }

  const next = {
    ...snapshot,
    accounts: remaining,
  };
  if (snapshot.mode === "demo") saveDemoSnapshot(next);
  return next;
}
