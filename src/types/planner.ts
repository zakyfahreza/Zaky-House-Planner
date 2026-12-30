export type MemberRole = "super_admin" | "member";

export type CategoryGroupType = "fixed_bill" | "living" | "sinking_fund";

export type AccountType = "cash" | "bank" | "ewallet" | "savings";

export interface FinancialAccount {
  id: string;
  household_id: string;
  name: string;
  account_type: AccountType;
  account_number: string | null;
  balance: number;
  is_primary: boolean;
  color: string;
  notes?: string | null;
}

export type TransactionType = "income" | "expense";

export type MealSlot = "pagi" | "malam";

export type ProteinType = "telur" | "tahu" | "tempe" | "ikan" | "kombinasi";

export type VeggieStyle = "tumis" | "kuah";

export type GroceryCategory = "lauk" | "sayur" | "bumbu";

export interface Household {
  id: string;
  name: string;
  monthly_food_budget: number;
  created_at?: string;
}

export interface MemberProfile {
  id: string;
  household_id: string;
  full_name: string;
  email: string;
  role: MemberRole;
  is_active: boolean;
  avatar_label: string;
  created_at?: string;
}

export interface BudgetCategory {
  id: string;
  household_id: string;
  name: string;
  group_type: CategoryGroupType;
  icon: string;
  color: string;
  monthly_limit: number;
  due_day: number | null;
  sort_order: number;
}

export interface TransactionRecord {
  id: string;
  household_id: string;
  category_id: string | null;
  account_id?: string | null;
  type: TransactionType;
  amount: number;
  title: string;
  notes: string | null;
  transaction_date: string;
  created_by: string | null;
  created_by_name: string;
  created_at?: string;
}

export interface BillPayment {
  id: string;
  household_id: string;
  category_id: string;
  month_key: string;
  is_paid: boolean;
  paid_amount: number;
  paid_at: string | null;
  transaction_id: string | null;
}

export interface RecipeIngredient {
  name: string;
  qty: number;
  unit: string;
  category: GroceryCategory;
  est_price: number;
}

export interface MealPlanItem {
  id: string;
  household_id: string;
  plan_month: string;
  day_number: number;
  slot: MealSlot;
  recipe_id: string;
  dish_title: string;
  protein_type: ProteinType;
  veggie_style: VeggieStyle;
  shared_base_note: string | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  estimated_cost: number;
  is_cooked: boolean;
}

export interface AggregatedGroceryItem {
  item_key: string;
  name: string;
  total_qty: number;
  unit: string;
  category: GroceryCategory;
  est_price: number;
  is_checked: boolean;
  used_in_dishes: string[];
}

export type GroceryCycle =
  | { type: "today"; day: number }
  | { type: "3day"; startDay: number }
  | { type: "5day"; startDay: number };

export type ReminderCategory = "keuangan" | "rumah" | "belanja" | "keluarga";

export interface HouseholdReminder {
  id: string;
  household_id: string;
  title: string;
  reminder_date: string;
  reminder_time: string | null;
  category: ReminderCategory;
  notes: string | null;
  is_done: boolean;
  created_by: string | null;
  created_by_name: string;
  created_at?: string;
}

export type AiProposedAction =
  | {
      id: string;
      kind: "update_category_budget";
      label: string;
      description: string;
      categoryId: string;
      categoryName: string;
      newLimit: number;
      dueDay: number | null;
    }
  | {
      id: string;
      kind: "add_category";
      label: string;
      description: string;
      name: string;
      groupType: CategoryGroupType;
      monthlyLimit: number;
      dueDay: number | null;
    }
  | {
      id: string;
      kind: "add_transaction";
      label: string;
      description: string;
      txType: TransactionType;
      title: string;
      amount: number;
      categoryId: string | null;
      transactionDate: string;
      notes?: string;
    }
  | {
      id: string;
      kind: "add_reminder";
      label: string;
      description: string;
      title: string;
      reminderDate: string;
      reminderTime?: string;
      category: ReminderCategory;
      notes?: string;
    }
  | {
      id: string;
      kind: "swap_meal";
      label: string;
      description: string;
      dayNumber: number;
      slot: MealSlot;
      recipeId: string;
      dishTitle: string;
    }
  | {
      id: string;
      kind: "add_gorengan_side";
      label: string;
      description: string;
      dayNumber: number;
      slot: MealSlot;
      recipeId: string;
      dishTitle: string;
    }
  | {
      id: string;
      kind: "regenerate_meals";
      label: string;
      description: string;
      seedOffset: number;
      preferenceNote: string;
    };

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: "gemini" | "smart_advisor";
  actions?: AiProposedAction[];
  actionStatuses?: Record<string, "pending" | "approved" | "rejected">;
  createdAt: string;
}

export interface PlannerSnapshot {
  mode: "supabase" | "demo";
  household: Household;
  currentUser: MemberProfile;
  members: MemberProfile[];
  accounts: FinancialAccount[];
  categories: BudgetCategory[];
  transactions: TransactionRecord[];
  billPayments: BillPayment[];
  mealPlans: MealPlanItem[];
  groceryChecks: Record<string, boolean>;
  reminders: HouseholdReminder[];
}
