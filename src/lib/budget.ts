import type {
  BillPayment,
  BudgetCategory,
  TransactionRecord,
} from "@/types/planner";

export interface CategoryBudgetStatus {
  category: BudgetCategory;
  spent: number;
  remaining: number;
  percentUsed: number;
  billPayment: BillPayment | null;
}

export interface MonthlyBudgetSummary {
  monthKey: string;
  totalIncome: number;
  totalExpense: number;
  totalAllocated: number;
  unallocatedIncome: number;
  fixedBillLimit: number;
  fixedBillSpent: number;
  unpaidBillsAmount: number;
  safeToSpend: number;
  categoryStatuses: CategoryBudgetStatus[];
}

export function computeMonthlyBudgetSummary(
  monthKey: string,
  categories: BudgetCategory[],
  transactions: TransactionRecord[],
  billPayments: BillPayment[]
): MonthlyBudgetSummary {
  const monthTx = transactions.filter((t) =>
    t.transaction_date.startsWith(monthKey)
  );

  const totalIncome = monthTx
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const totalExpense = monthTx
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const spentByCategory = new Map<string, number>();
  for (const tx of monthTx) {
    if (tx.type === "expense" && tx.category_id) {
      spentByCategory.set(
        tx.category_id,
        (spentByCategory.get(tx.category_id) ?? 0) + Number(tx.amount)
      );
    }
  }

  const billByCategory = new Map<string, BillPayment>();
  for (const bp of billPayments) {
    if (bp.month_key === monthKey) {
      billByCategory.set(bp.category_id, bp);
    }
  }

  const sortedCategories = [...categories].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const categoryStatuses: CategoryBudgetStatus[] = sortedCategories.map(
    (category) => {
      const spent = spentByCategory.get(category.id) ?? 0;
      const limit = Number(category.monthly_limit);
      const remaining = limit - spent;
      const percentUsed =
        limit > 0 ? Math.min(999, Math.round((spent / limit) * 100)) : 0;

      return {
        category,
        spent,
        remaining,
        percentUsed,
        billPayment: billByCategory.get(category.id) ?? null,
      };
    }
  );

  const totalAllocated = sortedCategories.reduce(
    (acc, c) => acc + Number(c.monthly_limit),
    0
  );

  const fixedBills = categoryStatuses.filter(
    (cs) => cs.category.group_type === "fixed_bill"
  );
  const fixedBillLimit = fixedBills.reduce(
    (acc, cs) => acc + Number(cs.category.monthly_limit),
    0
  );
  const fixedBillSpent = fixedBills.reduce((acc, cs) => acc + cs.spent, 0);

  const unpaidBillsAmount = fixedBills.reduce((acc, cs) => {
    if (cs.billPayment?.is_paid) return acc;
    return acc + Math.max(0, Number(cs.category.monthly_limit) - cs.spent);
  }, 0);

  const cashLeft = totalIncome - totalExpense;
  const safeToSpend = cashLeft - unpaidBillsAmount;

  return {
    monthKey,
    totalIncome,
    totalExpense,
    totalAllocated,
    unallocatedIncome: totalIncome - totalAllocated,
    fixedBillLimit,
    fixedBillSpent,
    unpaidBillsAmount,
    safeToSpend,
    categoryStatuses,
  };
}
