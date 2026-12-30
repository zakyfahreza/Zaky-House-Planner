"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BellRing,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBasket,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { AiAssistantTab } from "@/components/AiAssistantTab";
import { AuthView } from "@/components/AuthView";
import { BudgetTab } from "@/components/BudgetTab";
import { DashboardTab } from "@/components/DashboardTab";
import { GroceryTab } from "@/components/GroceryTab";
import { MealPlannerTab } from "@/components/MealPlannerTab";
import { ModalPortal } from "@/components/ModalPortal";
import { QuickTxModal } from "@/components/QuickTxModal";
import { RemindersTab } from "@/components/RemindersTab";
import { SettingsTab } from "@/components/SettingsTab";
import { SiteIcon } from "@/components/SiteIcon";
import { computeMonthlyBudgetSummary } from "@/lib/budget";
import {
  formatMonthLabel,
  formatRupiah,
  formatSharedBaseNote,
  getCurrentMonthKey,
  shiftMonthKey,
} from "@/lib/format";
import {
  applyIngredientSettingsToMeals,
  buildIngredientCatalog,
  EMPTY_INGREDIENT_SETTINGS,
  loadStoredIngredientSettings,
  saveStoredIngredientSettings,
  type IngredientCatalogEntry,
  type IngredientPriceSettings,
} from "@/lib/ingredient-prices";
import {
  addCategoryAction,
  addGorenganToMealAction,
  createAccountAction,
  createReminderAction,
  createTransactionAction,
  deleteAccountAction,
  deleteCategoryAction,
  deleteReminderAction,
  deleteTransactionAction,
  fetchSupabaseSnapshot,
  loadDemoSnapshot,
  payMultiMonthBillAction,
  replaceMonthMealPlansAction,
  resetDemoSnapshot,
  saveDemoSnapshot,
  swapMealRecipeAction,
  toggleBillPaymentAction,
  toggleGroceryCheckAction,
  toggleMealCookedAction,
  toggleReminderDoneAction,
  updateAccountAction,
  updateCategoryBudgetAction,
} from "@/lib/planner-store";
import {
  generate30DayMealPlan,
  getAllRecipesCatalog,
  getGorenganRecipesCatalog,
  type RecipeTemplate,
} from "@/lib/recipes";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEFAULT_SITE_PREFERENCES,
  type SitePreferences,
} from "@/lib/theme";
import type {
  AccountType,
  AiProposedAction,
  BudgetCategory,
  CategoryGroupType,
  GroceryCategory,
  MealPlanItem,
  MemberProfile,
  PlannerSnapshot,
  TransactionType,
} from "@/types/planner";

type NavTab =
  | "dashboard"
  | "assistant"
  | "budget"
  | "reminders"
  | "meals"
  | "grocery"
  | "settings";

const SITE_PREFS_KEY = "zaky_planner_site_prefs_v1";
const SIDEBAR_COLLAPSED_KEY = "zaky_planner_sidebar_collapsed_v1";
const SUPA_CACHE_KEY = "zaky_planner_supa_cache_v1";
const ACTIVE_TAB_KEY = "zaky_planner_active_tab_v1";

const VALID_NAV_TABS: NavTab[] = [
  "dashboard",
  "assistant",
  "budget",
  "reminders",
  "meals",
  "grocery",
  "settings",
];

function saveSupaCache(data: PlannerSnapshot) {
  if (typeof window === "undefined" || data.mode !== "supabase") return;
  try {
    window.localStorage.setItem(SUPA_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

function loadSupaCache(): PlannerSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SUPA_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlannerSnapshot;
    return parsed?.mode === "supabase" ? parsed : null;
  } catch {
    return null;
  }
}

function clearSupaCache() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SUPA_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface PlannerAppProps {
  initialMonthKey: string;
  initialSnapshot: PlannerSnapshot | null;
}

export function PlannerApp({
  initialMonthKey,
  initialSnapshot,
}: PlannerAppProps) {
  const [monthKey, setMonthKey] = useState<string>(initialMonthKey);
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [visitedTabs, setVisitedTabs] = useState<NavTab[]>(["dashboard"]);
  const [snapshot, setSnapshot] = useState<PlannerSnapshot | null>(
    initialSnapshot
  );
  const snapshotRef = useRef<PlannerSnapshot | null>(initialSnapshot);
  const skipInitialFetchRef = useRef<boolean>(
    initialSnapshot?.mode === "supabase"
  );
  useEffect(() => {
    snapshotRef.current = snapshot;
    if (snapshot?.mode === "supabase") {
      saveSupaCache(snapshot);
    }
  }, [snapshot]);
  const [demoForced, setDemoForced] = useState(false);
  const [authScreenRequested, setAuthScreenRequested] = useState(false);

  const [prefs, setPrefs] = useState<SitePreferences>(DEFAULT_SITE_PREFERENCES);
  const [ingredientSettings, setIngredientSettings] =
    useState<IngredientPriceSettings>(EMPTY_INGREDIENT_SETTINGS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const mobileTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillPos, setPillPos] = useState<{ left: number; width: number }>({
    left: 6,
    width: 96,
  });

  const [txModalState, setTxModalState] = useState<{
    open: boolean;
    type: TransactionType;
    categoryId: string | null;
    amount: number;
    title: string;
  }>({
    open: false,
    type: "expense",
    categoryId: null,
    amount: 0,
    title: "",
  });

  const [activeRecipe, setActiveRecipe] = useState<MealPlanItem | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const raw = window.localStorage.getItem(SITE_PREFS_KEY);
        if (raw) {
          const parsed = {
            ...DEFAULT_SITE_PREFERENCES,
            ...(JSON.parse(raw) as Partial<SitePreferences>),
          };
          if (parsed.siteName === "RumahZaky") {
            parsed.siteName = "Rumah Zaky";
          }
          setPrefs(parsed);
        }
      } catch {
        // Ignore storage errors
      }
      try {
        if (window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1") {
          setSidebarCollapsed(true);
        }
        const savedTab = window.sessionStorage.getItem(ACTIVE_TAB_KEY) as NavTab | null;
        if (savedTab && VALID_NAV_TABS.includes(savedTab)) {
          setActiveTab(savedTab);
          setVisitedTabs((prev) =>
            prev.includes(savedTab) ? prev : [...prev, savedTab]
          );
        }
      } catch {
        // Ignore storage errors
      }
      setIngredientSettings(loadStoredIngredientSettings());
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.fontScale === "normal") {
      delete root.dataset.fontScale;
    } else {
      root.dataset.fontScale = prefs.fontScale;
    }
    if (prefs.cardDensity === "normal") {
      delete root.dataset.cardDensity;
    } else {
      root.dataset.cardDensity = prefs.cardDensity;
    }
  }, [prefs.fontScale, prefs.cardDensity]);

  function commitIngredientSettings(
    updater: (prev: IngredientPriceSettings) => IngredientPriceSettings
  ) {
    setIngredientSettings((prev) => {
      const next = updater(prev);
      saveStoredIngredientSettings(next);
      return next;
    });
  }

  function handleSaveIngredientItem(payload: {
    mode: "add" | "edit";
    itemKey?: string;
    isCustom?: boolean;
    name: string;
    unit: string;
    category: GroceryCategory;
    unitPrice: number;
  }) {
    commitIngredientSettings((prev) => {
      if (payload.mode === "add") {
        const newItem = {
          itemKey: `custom_${Date.now()}__${payload.unit.trim().toLowerCase()}`,
          name: payload.name,
          unit: payload.unit,
          category: payload.category,
          unitPrice: Math.max(0, Math.round(payload.unitPrice)),
        };
        return {
          ...prev,
          customItems: [...prev.customItems, newItem],
        };
      }

      if (payload.itemKey && payload.isCustom) {
        return {
          ...prev,
          customItems: prev.customItems.map((c) =>
            c.itemKey === payload.itemKey
              ? {
                  ...c,
                  name: payload.name,
                  unit: payload.unit,
                  category: payload.category,
                  unitPrice: Math.max(0, Math.round(payload.unitPrice)),
                }
              : c
          ),
        };
      }

      if (payload.itemKey) {
        return {
          ...prev,
          overrides: {
            ...prev.overrides,
            [payload.itemKey]: {
              ...(prev.overrides[payload.itemKey] ?? {}),
              name: payload.name,
              unit: payload.unit,
              category: payload.category,
              unitPrice: Math.max(0, Math.round(payload.unitPrice)),
              deleted: false,
            },
          },
        };
      }

      return prev;
    });
  }

  function handleQuickUpdateIngredientPrice(
    item: IngredientCatalogEntry,
    unitPrice: number | null
  ) {
    commitIngredientSettings((prev) => {
      if (item.isCustom) {
        return {
          ...prev,
          customItems: prev.customItems.map((c) =>
            c.itemKey === item.itemKey
              ? {
                  ...c,
                  unitPrice:
                    unitPrice === null
                      ? c.unitPrice
                      : Math.max(0, Math.round(unitPrice)),
                }
              : c
          ),
        };
      }

      const existing = prev.overrides[item.itemKey] ?? {};
      if (unitPrice === null) {
        const nextOverrides = { ...prev.overrides };
        const { unitPrice: removedPrice, ...rest } = existing;
        void removedPrice;
        if (Object.keys(rest).length === 0) {
          delete nextOverrides[item.itemKey];
        } else {
          nextOverrides[item.itemKey] = rest;
        }
        return { ...prev, overrides: nextOverrides };
      }

      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [item.itemKey]: {
            ...existing,
            unitPrice: Math.max(0, Math.round(unitPrice)),
            deleted: false,
          },
        },
      };
    });
  }

  function handleDeleteIngredientItem(item: IngredientCatalogEntry) {
    commitIngredientSettings((prev) => {
      if (item.isCustom) {
        return {
          ...prev,
          customItems: prev.customItems.filter(
            (c) => c.itemKey !== item.itemKey
          ),
        };
      }
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [item.itemKey]: {
            ...(prev.overrides[item.itemKey] ?? {}),
            deleted: true,
          },
        },
      };
    });
  }

  function handleResetIngredientSettings() {
    commitIngredientSettings(() => EMPTY_INGREDIENT_SETTINGS);
  }

  useEffect(() => {
    let blurTimer: number | null = null;

    const isEditableTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        return true;
      }
      if (el instanceof HTMLInputElement) {
        return ![
          "checkbox",
          "radio",
          "button",
          "submit",
          "reset",
          "file",
        ].includes(el.type);
      }
      return el.isContentEditable;
    };

    const syncKeyboardState = () => {
      const vv = window.visualViewport;
      const vvShrink = Boolean(vv && vv.height < window.innerHeight * 0.8);
      setKeyboardOpen(vvShrink || isEditableTarget(document.activeElement));
    };

    const onFocusIn = (ev: FocusEvent) => {
      if (blurTimer) {
        window.clearTimeout(blurTimer);
        blurTimer = null;
      }
      if (isEditableTarget(ev.target)) {
        setKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(syncKeyboardState, 120);
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", syncKeyboardState);

    return () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", syncKeyboardState);
    };
  }, []);

  function updateSitePrefs(patch: Partial<SitePreferences>) {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SITE_PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function resetSitePrefs() {
    setPrefs(DEFAULT_SITE_PREFERENCES);
    try {
      window.localStorage.setItem(
        SITE_PREFS_KEY,
        JSON.stringify(DEFAULT_SITE_PREFERENCES)
      );
    } catch {
      // Ignore storage errors
    }
  }

  useLayoutEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const mobileKey = activeTab === "settings" ? "dashboard" : activeTab;
      const el = mobileTabRefs.current[mobileKey];
      if (el) {
        setPillPos({ left: el.offsetLeft, width: el.offsetWidth });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab]);

  const switchTab = useCallback((nextTab: NavTab) => {
    setVisitedTabs((prev) =>
      prev.includes(nextTab) ? prev : [...prev, nextTab]
    );
    setActiveTab(nextTab);
    setMobileMenuOpen(false);
    try {
      window.sessionStorage.setItem(ACTIVE_TAB_KEY, nextTab);
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== "undefined" && window.scrollY > 24) {
      window.scrollTo(0, 0);
    }
  }, []);

  const loadData = useCallback(async (targetMonth: string, useDemo = false) => {
    if (!useDemo && isSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      const sessionRes = supabase ? await supabase.auth.getSession() : null;
      const hasSession = Boolean(sessionRes?.data?.session);

      if (hasSession && !snapshotRef.current) {
        const cached = loadSupaCache();
        if (cached) {
          setSnapshot(cached);
        }
      }

      const supaSnap = await fetchSupabaseSnapshot(targetMonth);
      if (supaSnap) {
        setSnapshot(supaSnap);
        return;
      }

      if (!hasSession) {
        clearSupaCache();
        setSnapshot(null);
      }
      return;
    }
    setSnapshot(loadDemoSnapshot(targetMonth));
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        clearSupaCache();
        setSnapshot(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (authScreenRequested) return;
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    let active = true;
    const useDemo = !isSupabaseConfigured() || demoForced;
    Promise.resolve().then(async () => {
      if (!active) return;
      const targetMonth = monthKey || getCurrentMonthKey();
      await loadData(targetMonth, useDemo);
    });
    return () => {
      active = false;
    };
  }, [monthKey, demoForced, authScreenRequested, loadData]);

  async function handleLogout() {
    clearSupaCache();
    try {
      window.sessionStorage.removeItem(ACTIVE_TAB_KEY);
    } catch {
      // Ignore storage errors
    }
    if (snapshot?.mode === "supabase") {
      const supabase = createSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
      setSnapshot(null);
    } else {
      setDemoForced(false);
      setAuthScreenRequested(true);
      setSnapshot(null);
    }
  }

  function handleOpenQuickAdd(opts?: {
    type?: TransactionType;
    categoryId?: string | null;
    amount?: number;
    title?: string;
  }) {
    setTxModalState({
      open: true,
      type: opts?.type ?? "expense",
      categoryId: opts?.categoryId ?? null,
      amount: opts?.amount ?? 0,
      title: opts?.title ?? "",
    });
  }

  const monthMeals = useMemo(() => {
    if (!snapshot) return [];
    const raw = snapshot.mealPlans.filter((m) => m.plan_month === monthKey);
    return applyIngredientSettingsToMeals(raw, ingredientSettings);
  }, [snapshot, monthKey, ingredientSettings]);

  const displaySnapshot = useMemo(() => {
    if (!snapshot) return null;
    if (Object.keys(ingredientSettings.overrides).length === 0) return snapshot;
    return {
      ...snapshot,
      mealPlans: applyIngredientSettingsToMeals(
        snapshot.mealPlans,
        ingredientSettings
      ),
    };
  }, [snapshot, ingredientSettings]);

  const ingredientCatalog = useMemo(() => {
    const baseMeals = snapshot?.mealPlans ?? [];
    return buildIngredientCatalog(
      [...baseMeals, ...getAllRecipesCatalog()],
      ingredientSettings
    );
  }, [snapshot?.mealPlans, ingredientSettings]);

  if (!snapshot || !displaySnapshot) {
    return (
      <AuthView
        onSuccessLogin={async () => {
          const targetMonth = monthKey || getCurrentMonthKey();
          if (!monthKey) setMonthKey(targetMonth);
          setAuthScreenRequested(false);
          setDemoForced(false);
          await loadData(targetMonth, false);
        }}
        onEnterDemoMode={() => {
          const targetMonth = monthKey || getCurrentMonthKey();
          if (!monthKey) setMonthKey(targetMonth);
          setAuthScreenRequested(false);
          setDemoForced(true);
          setSnapshot(loadDemoSnapshot(targetMonth));
        }}
      />
    );
  }

  const summary = computeMonthlyBudgetSummary(
    monthKey,
    snapshot.categories,
    snapshot.transactions,
    snapshot.billPayments
  );

  const isSuperAdmin = snapshot.currentUser.role === "super_admin";

  const unpaidBillsCount = summary.categoryStatuses.filter(
    (cs) => cs.category.group_type === "fixed_bill" && !cs.billPayment?.is_paid
  ).length;
  const cookedMealsCount = monthMeals.filter((m) => m.is_cooked).length;
  const pendingRemindersCount = (snapshot.reminders ?? []).filter(
    (r) => !r.is_done
  ).length;

  const sidebarSections: Array<{
    section: string;
    items: Array<{
      id: NavTab;
      label: string;
      icon: React.ReactNode;
      badge?: string;
      adminOnly?: boolean;
    }>;
  }> = [
      {
        section: "Utama",
        items: [
          {
            id: "dashboard",
            label: "Beranda",
            icon: <LayoutDashboard className="h-4 w-4" />,
          },
          {
            id: "reminders",
            label: "Agenda & Pengingat",
            icon: <BellRing className="h-4 w-4" />,
            badge:
              pendingRemindersCount > 0 ? `${pendingRemindersCount}` : undefined,
          },
        ],
      },
      {
        section: "Keuangan & Anggaran",
        items: [
          {
            id: "budget",
            label: "Keuangan & Anggaran",
            icon: <Wallet className="h-4 w-4" />,
            badge: unpaidBillsCount > 0 ? `${unpaidBillsCount} tagihan` : "Lunas",
          },
        ],
      },
      {
        section: "Menu 30 Hari",
        items: [
          {
            id: "meals",
            label: "Planner Menu",
            icon: <CalendarDays className="h-4 w-4" />,
            badge: `${cookedMealsCount}/${monthMeals.length}`,
          },
        ],
      },
      {
        section: "Belanja Sayur",
        items: [
          {
            id: "grocery",
            label: "Daftar Belanja",
            icon: <ShoppingBasket className="h-4 w-4" />,
          },
        ],
      },
      {
        section: "Asisten AI",
        items: [
          {
            id: "assistant",
            label: "Diskusi & Rekomendasi",
            icon: <Bot className="h-4 w-4" />,
          },
        ],
      },
      {
        section: "Kelola",
        items: [
          {
            id: "settings",
            label: "Pengaturan",
            icon: <Settings className="h-4 w-4" />,
          },
        ],
      },
    ];

  const pageHeaderMeta: Record<NavTab, { title: string; subtitle: string }> = {
    dashboard: {
      title: "Beranda Keluarga",
      subtitle: `${prefs.siteName || snapshot.household.name} • Ringkasan & kalender`,
    },
    assistant: {
      title: "Diskusi Asisten AI",
      subtitle: "Konsultasi budget, menu 30 hari & terapkan saran otomatis",
    },
    reminders: {
      title: "Agenda & Pengingat",
      subtitle: "Jadwal kegiatan & pengingat penting mendatang",
    },
    budget: {
      title: "Keuangan & Anggaran",
      subtitle: "Atur pemasukan, target anggaran & jadwal tagihan",
    },
    meals: {
      title: "Menu Masak 30 Hari",
      subtitle: "2x sehari • Belanja pagi sekali di tukang sayur",
    },
    grocery: {
      title: "Daftar Belanja Sayur",
      subtitle: "Rekap bahan otomatis siap bawa ke tukang sayur",
    },
    settings: {
      title: "Pengaturan",
      subtitle: "Kelola identitas website, rekening, harga bahan & anggota",
    },
  };

  const userInitial = snapshot.currentUser.full_name
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen text-[var(--theme-ink)]">
      {/* Desktop Floating Card Sidebar dengan Nuansa Watercolor & Botanical */}
      <aside
        className={`fixed inset-y-3 left-3 z-30 hidden flex-col overflow-hidden rounded-[26px] border border-[var(--theme-border)] bg-white/95 shadow-[0_12px_32px_-16px_rgba(31,58,43,0.18)] backdrop-blur-md transition-[width,padding] duration-250 ease-out md:flex ${
          sidebarCollapsed ? "w-[80px] p-2.5" : "w-[304px] p-3.5"
        }`}
      >
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={900}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-18 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-olive.png"
          alt=""
          width={513}
          height={947}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-6 h-52 w-auto select-none opacity-15"
        />
        <div
          className={`relative z-10 flex border-b border-[var(--theme-border)] pb-3.5 ${
            sidebarCollapsed
              ? "flex-col items-center gap-2 px-0"
              : "items-center justify-between gap-2 px-1.5"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--theme-primary)] text-white shadow-xs">
              <SiteIcon iconId={prefs.siteIcon} className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate font-display text-lg leading-none text-[var(--theme-ink)]">
                  {prefs.siteName || "Rumah Zaky"}
                </p>
                <p className="mt-1 truncate text-[11px] font-medium text-[var(--theme-muted)]">
                  {prefs.siteSubtitle || "Planner Rumah Tangga"}
                </p>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {!sidebarCollapsed && snapshot.mode === "demo" && (
              <span className="rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)]">
                Demo
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSidebarCollapsed((prev) => {
                  const next = !prev;
                  try {
                    window.localStorage.setItem(
                      SIDEBAR_COLLAPSED_KEY,
                      next ? "1" : "0"
                    );
                  } catch {
                    // Ignore storage errors
                  }
                  return next;
                });
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--theme-border)] bg-white/90 text-[var(--theme-muted)] shadow-2xs transition hover:border-[var(--theme-soft-strong)] hover:bg-[var(--theme-soft)] hover:text-[var(--theme-ink)]"
              title={sidebarCollapsed ? "Perluas sidebar" : "Minimize sidebar"}
              aria-label={
                sidebarCollapsed ? "Perluas sidebar" : "Minimize sidebar"
              }
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Separated Sidebar Navigation Categories */}
        <nav className="relative z-10 mt-3.5 flex-1 space-y-3.5 overflow-y-auto no-scrollbar">
          {sidebarSections.map((group, groupIdx) => {
            const visibleItems = group.items.filter(
              (item) => !item.adminOnly || isSuperAdmin
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.section}>
                {sidebarCollapsed ? (
                  groupIdx > 0 && (
                    <div className="mx-2 mb-2 h-px bg-[var(--theme-border)]/70" />
                  )
                ) : (
                  <p className="mb-1.5 px-2.5 text-[11px] font-bold text-[var(--theme-muted)]">
                    {group.section}
                  </p>
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => switchTab(item.id)}
                        title={
                          sidebarCollapsed
                            ? item.badge
                              ? `${item.label} (${item.badge})`
                              : item.label
                            : undefined
                        }
                        className={`relative flex w-full items-center rounded-2xl transition-colors ${
                          sidebarCollapsed
                            ? "h-11 justify-center px-0"
                            : "justify-between gap-2 px-2.5 py-2.5 text-left text-[12.5px] font-semibold"
                        } ${
                          active
                            ? "bg-[var(--theme-primary)] text-white shadow-xs"
                            : "text-[var(--theme-muted)] hover:bg-[var(--theme-soft)]/60 hover:text-[var(--theme-ink)]"
                        }`}
                      >
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className="shrink-0">{item.icon}</span>
                          {!sidebarCollapsed && (
                            <span className="whitespace-nowrap">
                              {item.label}
                            </span>
                          )}
                        </span>
                        {sidebarCollapsed && item.badge && (
                          <span
                            className={`absolute right-2 top-2 h-2 w-2 rounded-full ${
                              active ? "bg-white" : "bg-[var(--theme-primary)]"
                            }`}
                          />
                        )}
                        {!sidebarCollapsed && item.badge && (
                          <span
                            className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Saldo Aman Card */}
        {sidebarCollapsed ? (
          <div
            title={`Saldo aman: ${formatRupiah(summary.safeToSpend)}`}
            className="relative z-10 mt-3 flex flex-col items-center rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 p-2 text-center backdrop-blur-xs"
          >
            <Sparkles className="h-4 w-4 text-[var(--theme-primary)]" />
            <span className="mt-1 text-[9px] font-bold text-[var(--theme-soft-text)]">
              Saldo
            </span>
          </div>
        ) : (
          <div className="relative z-10 mt-3 rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 p-3.5 backdrop-blur-xs">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--theme-soft-text)]">
              <span>Saldo aman</span>
              <Sparkles className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
            </div>
            <p className="mt-1 text-base font-extrabold tabular-nums text-[var(--theme-ink)]">
              {formatRupiah(summary.safeToSpend)}
            </p>
          </div>
        )}

        {/* User Profile & Demo Account Switcher */}
        <div
          className={`relative z-10 mt-3 rounded-2xl border border-[var(--theme-border)] bg-white/85 backdrop-blur-xs ${
            sidebarCollapsed ? "p-2" : "p-3"
          }`}
        >
          <div
            className={`flex items-center ${
              sidebarCollapsed ? "flex-col gap-2" : "gap-2.5"
            }`}
          >
            <div
              title={`${snapshot.currentUser.full_name} (${
                isSuperAdmin ? "Super Admin" : snapshot.currentUser.avatar_label
              })`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--theme-primary)] text-xs font-bold text-white"
            >
              {userInitial}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[var(--theme-ink)]">
                  {snapshot.currentUser.full_name}
                </p>
                <p className="text-[10px] text-[var(--theme-muted)]">
                  {isSuperAdmin ? "Super Admin" : snapshot.currentUser.avatar_label}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[var(--theme-border)] bg-white p-1.5 text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
              title={snapshot.mode === "demo" ? "Ke Halaman Login" : "Keluar"}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>

          {!sidebarCollapsed && snapshot.mode === "demo" && snapshot.members.length > 1 && (
            <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-xl border border-[var(--theme-border)] bg-white p-1">
              {snapshot.members.slice(0, 2).map((m) => {
                const selected = m.id === snapshot.currentUser.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      const next = { ...snapshot, currentUser: m };
                      setSnapshot(next);
                      saveDemoSnapshot(next);
                    }}
                    className={`truncate rounded-lg px-2 py-1 text-[10px] font-bold transition ${selected
                      ? "bg-[var(--theme-primary)] text-white"
                      : "text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                      }`}
                  >
                    {m.role === "super_admin" ? "Suami (Admin)" : "Istri"}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`transition-[padding] duration-250 ease-out ${
          sidebarCollapsed ? "md:pl-[106px]" : "md:pl-[330px]"
        }`}
      >
        {/* Mobile & Desktop Header — di mobile scroll normal agar layar lega, di desktop tetap sticky */}
        <header className="relative z-20 pt-3 md:sticky md:top-0 md:pt-4">
          <div className="mx-auto max-w-6xl px-3 sm:px-6">
            <div className="relative overflow-hidden rounded-[22px] border border-[var(--theme-border)] bg-white/92 px-3.5 py-3 shadow-[0_6px_22px_-10px_rgba(31,58,43,0.14)] backdrop-blur-md sm:px-5">
              <Image
                src="/assets/watercolor-wash.jpg"
                alt=""
                width={900}
                height={300}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-15 mix-blend-multiply"
              />
              <Image
                src="/assets/botanical-line.png"
                alt=""
                width={333}
                height={683}
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -top-8 hidden h-32 w-auto select-none opacity-20 md:block"
              />
              <div className="relative z-10 flex items-center justify-between gap-2.5">
                {/* Brand (Mobile) / Page Title (Desktop) */}
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--theme-primary)] text-white shadow-xs md:hidden">
                    <SiteIcon iconId={prefs.siteIcon} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h1 className="truncate font-display text-lg leading-tight text-[var(--theme-ink)] md:hidden">
                        {prefs.siteName || "Rumah Zaky"}
                      </h1>
                      <h1 className="hidden truncate font-display text-2xl leading-tight text-[var(--theme-ink)] md:block">
                        {pageHeaderMeta[activeTab].title}
                      </h1>
                      {snapshot.mode === "demo" && (
                        <span className="shrink-0 rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)] md:hidden">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-[var(--theme-muted)]">
                      <span className="md:hidden">
                        {prefs.siteSubtitle || "Planner Rumah Tangga"}
                      </span>
                      <span className="hidden md:inline">
                        {pageHeaderMeta[activeTab].subtitle}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Right Actions */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {/* Month Switcher (Desktop) */}
                  <div className="hidden items-center gap-0.5 rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-1.5 py-1 md:flex">
                    <button
                      type="button"
                      onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                      className="rounded-full p-1 text-[var(--theme-muted)] hover:bg-white"
                      aria-label="Bulan sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="min-w-[98px] text-center text-xs font-bold text-[var(--theme-ink)]">
                      {formatMonthLabel(monthKey)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                      className="rounded-full p-1 text-[var(--theme-muted)] hover:bg-white"
                      aria-label="Bulan berikutnya"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Desktop Primary CTA */}
                  <button
                    type="button"
                    onClick={() => handleOpenQuickAdd({ type: "expense" })}
                    className="hidden items-center gap-1.5 rounded-full bg-[var(--theme-primary)] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)] md:inline-flex"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Catat Transaksi
                  </button>

                  {snapshot.mode === "demo" && (
                    <button
                      type="button"
                      onClick={() => setSnapshot(resetDemoSnapshot(monthKey))}
                      className="hidden rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-2 text-[var(--theme-muted)] hover:bg-white md:inline-flex"
                      title="Reset Data Demo"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  )}

                  {/* Mobile Settings Button */}
                  <button
                    type="button"
                    onClick={() => {
                      switchTab("settings");
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition md:hidden ${activeTab === "settings"
                      ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                      : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-ink)]"
                      }`}
                    aria-label="Pengaturan"
                  >
                    <Settings className="h-4 w-4" />
                  </button>

                  {/* Mobile Account / Menu Button */}
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--theme-primary)] text-xs font-bold text-white shadow-xs md:hidden"
                    aria-label="Menu akun"
                  >
                    {userInitial}
                  </button>
                </div>
              </div>

              {/* Mobile Row 2: Sleek Month Pill + Active Page */}
              <div className="relative z-10 mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--theme-border)]/70 pt-2.5 md:hidden">
                <div className="flex items-center gap-1 rounded-full bg-[var(--theme-surface-muted)] px-1.5 py-1 border border-[var(--theme-border)]">
                  <button
                    type="button"
                    onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                    className="rounded-full p-0.5 text-[var(--theme-muted)]"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[88px] text-center text-[11px] font-bold text-[var(--theme-ink)]">
                    {formatMonthLabel(monthKey)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                    className="rounded-full p-0.5 text-[var(--theme-muted)]"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 rounded-full bg-[var(--theme-soft)] px-3 py-1 text-[11px] font-bold text-[var(--theme-soft-text)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--theme-primary)]" />
                  <span>{pageHeaderMeta[activeTab].title}</span>
                </div>
              </div>

              {/* Mobile Account & Admin Popover */}
              {mobileMenuOpen && (
                <div className="relative z-10 mt-2.5 space-y-2.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-3.5 md:hidden">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-[var(--theme-ink)]">
                        {snapshot.currentUser.full_name}
                      </p>
                      <p className="text-[11px] text-[var(--theme-muted)]">
                        {isSuperAdmin
                          ? "Super Admin"
                          : snapshot.currentUser.avatar_label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-full bg-white p-1 text-[var(--theme-muted)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {snapshot.mode === "demo" && snapshot.members.length > 1 && (
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 border border-[var(--theme-border)]">
                      {snapshot.members.slice(0, 2).map((m) => {
                        const selected = m.id === snapshot.currentUser.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              const next = { ...snapshot, currentUser: m };
                              setSnapshot(next);
                              saveDemoSnapshot(next);
                            }}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${selected
                              ? "bg-[var(--theme-primary)] text-white"
                              : "text-[var(--theme-muted)]"
                              }`}
                          >
                            {m.role === "super_admin" ? "Suami (Admin)" : "Istri"}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        switchTab("settings");
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--theme-border)] bg-white px-3 py-2 text-xs font-bold text-[var(--theme-ink)]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Pengaturan
                    </button>
                    {snapshot.mode === "demo" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSnapshot(resetDemoSnapshot(monthKey));
                          setMobileMenuOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--theme-border)] bg-white px-3 py-2 text-xs font-bold text-[var(--theme-muted)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--theme-border)] bg-white px-3 py-2 text-xs font-bold text-[var(--theme-muted)]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {snapshot.mode === "demo" ? "Login" : "Keluar"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace — lebar max-w-6xl px-3 sm:px-6 sama persis dengan Header */}
        <main
          className={`mx-auto max-w-6xl px-3 pt-4 sm:px-6 md:pb-12 md:pt-5 ${keyboardOpen ? "pb-6" : "pb-32"
            }`}
        >
          <div>
            {visitedTabs.includes("dashboard") && (
              <div
                className={
                  activeTab === "dashboard" ? "animate-tab-fade" : "hidden"
                }
              >
                <DashboardTab
                  snapshot={displaySnapshot}
                  summary={summary}
                  monthKey={monthKey}
                  heroSubtitle={prefs.heroSubtitle}
                  onNavigate={(t) => switchTab(t)}
                  onQuickAdd={(opts) => handleOpenQuickAdd(opts)}
                  onToggleBillPaid={async (cat: BudgetCategory, amount: number) => {
                    const next = await toggleBillPaymentAction(
                      snapshot,
                      cat,
                      monthKey,
                      amount
                    );
                    setSnapshot(next);
                  }}
                  onOpenRecipe={(meal) => setActiveRecipe(meal)}
                  onToggleReminderDone={async (id) => {
                    const next = await toggleReminderDoneAction(snapshot, id);
                    setSnapshot(next);
                  }}
                />
              </div>
            )}

            {visitedTabs.includes("assistant") && (
              <div
                className={
                  activeTab === "assistant" ? "animate-tab-fade" : "hidden"
                }
              >
                <AiAssistantTab
                  snapshot={snapshot}
                  summary={summary}
                  monthKey={monthKey}
                  onApproveAction={async (action: AiProposedAction) => {
                    const current = snapshotRef.current ?? snapshot;
                    const commit = (next: PlannerSnapshot) => {
                      snapshotRef.current = next;
                      setSnapshot(next);
                    };

                    if (action.kind === "update_category_budget") {
                      commit(
                        await updateCategoryBudgetAction(
                          current,
                          action.categoryId,
                          action.newLimit,
                          action.dueDay
                        )
                      );
                      return;
                    }
                    if (action.kind === "add_category") {
                      commit(
                        await addCategoryAction(current, {
                          name: action.name,
                          group_type: action.groupType,
                          monthly_limit: action.monthlyLimit,
                          due_day: action.dueDay,
                          icon:
                            action.groupType === "fixed_bill"
                              ? "home"
                              : action.groupType === "sinking_fund"
                                ? "wrench"
                                : "wallet",
                          color: "#2F4156",
                        })
                      );
                      return;
                    }
                    if (action.kind === "add_transaction") {
                      commit(
                        await createTransactionAction(current, {
                          type: action.txType,
                          amount: action.amount,
                          title: action.title,
                          category_id: action.categoryId,
                          transaction_date: action.transactionDate,
                          notes: action.notes,
                        })
                      );
                      return;
                    }
                    if (action.kind === "add_reminder") {
                      commit(
                        await createReminderAction(current, {
                          title: action.title,
                          reminder_date: action.reminderDate,
                          reminder_time: action.reminderTime,
                          category: action.category,
                          notes: action.notes,
                        })
                      );
                      return;
                    }
                    if (action.kind === "swap_meal") {
                      const targetMeal = current.mealPlans.find(
                        (m) =>
                          m.plan_month === monthKey &&
                          m.day_number === action.dayNumber &&
                          m.slot === action.slot
                      );
                      const recipe = getAllRecipesCatalog().find(
                        (r) => r.id === action.recipeId
                      );
                      if (targetMeal && recipe) {
                        commit(
                          await swapMealRecipeAction(current, targetMeal.id, recipe)
                        );
                      }
                      return;
                    }
                    if (action.kind === "add_gorengan_side") {
                      const targetMeal = current.mealPlans.find(
                        (m) =>
                          m.plan_month === monthKey &&
                          m.day_number === action.dayNumber &&
                          m.slot === action.slot
                      );
                      const gorengan = getGorenganRecipesCatalog().find(
                        (g) => g.id === action.recipeId
                      );
                      if (targetMeal && gorengan) {
                        commit(
                          await addGorenganToMealAction(
                            current,
                            targetMeal.id,
                            gorengan
                          )
                        );
                      }
                      return;
                    }
                    if (action.kind === "regenerate_meals") {
                      const generated = generate30DayMealPlan(
                        current.household.id,
                        monthKey,
                        action.seedOffset,
                        { includeGorengan: true }
                      );
                      commit(
                        await replaceMonthMealPlansAction(
                          current,
                          monthKey,
                          generated
                        )
                      );
                    }
                  }}
                />
              </div>
            )}

            {visitedTabs.includes("reminders") && (
              <div
                className={
                  activeTab === "reminders" ? "animate-tab-fade" : "hidden"
                }
              >
                <RemindersTab
                  monthKey={monthKey}
                  reminders={snapshot.reminders ?? []}
                  onAddReminder={async (input) => {
                    const next = await createReminderAction(snapshot, input);
                    setSnapshot(next);
                  }}
                  onToggleDone={async (id) => {
                    const next = await toggleReminderDoneAction(snapshot, id);
                    setSnapshot(next);
                  }}
                  onDeleteReminder={async (id) => {
                    const next = await deleteReminderAction(snapshot, id);
                    setSnapshot(next);
                  }}
                />
              </div>
            )}

            {visitedTabs.includes("budget") && (
              <div
                className={
                  activeTab === "budget" ? "animate-tab-fade" : "hidden"
                }
              >
                <BudgetTab
                  snapshot={snapshot}
                  summary={summary}
                  monthKey={monthKey}
                  onQuickAdd={(opts) => handleOpenQuickAdd(opts)}
                  onUpdateCategoryBudget={async (
                    catId,
                    limit,
                    dueDay,
                    name,
                    groupType
                  ) => {
                    const next = await updateCategoryBudgetAction(
                      snapshot,
                      catId,
                      limit,
                      dueDay,
                      name,
                      groupType
                    );
                    setSnapshot(next);
                  }}
                  onAddCategory={async (input: {
                    name: string;
                    group_type: CategoryGroupType;
                    monthly_limit: number;
                    due_day: number | null;
                    icon: string;
                    color: string;
                  }) => {
                    const next = await addCategoryAction(snapshot, input);
                    setSnapshot(next);
                  }}
                  onDeleteCategory={async (catId) => {
                    const next = await deleteCategoryAction(snapshot, catId);
                    setSnapshot(next);
                  }}
                  onDeleteTransaction={async (txId) => {
                    const next = await deleteTransactionAction(snapshot, txId);
                    setSnapshot(next);
                  }}
                  onToggleBillPaid={async (cat, amount) => {
                    const next = await toggleBillPaymentAction(
                      snapshot,
                      cat,
                      monthKey,
                      amount
                    );
                    setSnapshot(next);
                  }}
                  onPayMultiMonthBill={async (input) => {
                    const next = await payMultiMonthBillAction(snapshot, input);
                    setSnapshot(next);
                  }}
                  onCreateAccount={async (input: {
                    name: string;
                    account_type: AccountType;
                    account_number?: string | null;
                    balance: number;
                    is_primary?: boolean;
                    color?: string;
                    notes?: string | null;
                  }) => {
                    const next = await createAccountAction(snapshot, input);
                    setSnapshot(next);
                  }}
                  onUpdateAccount={async (accountId, updates) => {
                    const next = await updateAccountAction(
                      snapshot,
                      accountId,
                      updates
                    );
                    setSnapshot(next);
                  }}
                  onDeleteAccount={async (accountId) => {
                    const next = await deleteAccountAction(snapshot, accountId);
                    setSnapshot(next);
                  }}
                />
              </div>
            )}

            {visitedTabs.includes("meals") && (
              <div
                className={
                  activeTab === "meals" ? "animate-tab-fade" : "hidden"
                }
              >
                <MealPlannerTab
                  monthKey={monthKey}
                  householdId={snapshot.household.id}
                  meals={monthMeals}
                  onRegenerate30Days={async ({
                    seedOffset,
                    preferenceNote,
                    useGemini,
                    includeGorengan,
                  }) => {
                    const res = await fetch("/api/meals/generate", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        householdId: snapshot.household.id,
                        planMonth: monthKey,
                        seedOffset,
                        preferenceNote,
                        useGemini,
                        includeGorengan,
                      }),
                    });
                    const json = await res.json();
                    if (!res.ok || !Array.isArray(json.meals)) {
                      return "Gagal menyusun ulang menu 30 hari.";
                    }
                    const next = await replaceMonthMealPlansAction(
                      snapshot,
                      monthKey,
                      json.meals
                    );
                    setSnapshot(next);
                    return json.source === "gemini"
                      ? "Menu 30 hari berhasil disusun ulang dengan Gemini AI!"
                      : "Menu 30 hari berhasil diperbarui dengan kombinasi resep tukang sayur!";
                  }}
                  onSwapRecipe={async (mealId: string, recipe: RecipeTemplate) => {
                    const next = await swapMealRecipeAction(
                      snapshot,
                      mealId,
                      recipe
                    );
                    setSnapshot(next);
                  }}
                  onAddGorengan={async (
                    mealId: string,
                    gorengan: RecipeTemplate
                  ) => {
                    const next = await addGorenganToMealAction(
                      snapshot,
                      mealId,
                      gorengan
                    );
                    setSnapshot(next);
                  }}
                  onToggleCooked={async (mealId: string) => {
                    const next = await toggleMealCookedAction(snapshot, mealId);
                    setSnapshot(next);
                  }}
                  onOpenRecipe={(meal) => setActiveRecipe(meal)}
                />
              </div>
            )}

            {visitedTabs.includes("grocery") && (
              <div
                className={
                  activeTab === "grocery" ? "animate-tab-fade" : "hidden"
                }
              >
                <GroceryTab
                  meals={monthMeals}
                  groceryChecks={snapshot.groceryChecks}
                  onToggleCheck={async (cycleKey, itemKey) => {
                    const next = await toggleGroceryCheckAction(
                      snapshot,
                      monthKey,
                      cycleKey,
                      itemKey
                    );
                    setSnapshot(next);
                  }}
                  onLogGroceryExpense={(estTotal, label) => {
                    const sayurCat = snapshot.categories.find((c) =>
                      c.name.toLowerCase().includes("sayur")
                    );
                    handleOpenQuickAdd({
                      type: "expense",
                      categoryId: sayurCat?.id ?? snapshot.categories[0]?.id ?? null,
                      amount: estTotal,
                      title: `Belanja Tukang Sayur (${label})`,
                    });
                  }}
                />
              </div>
            )}

            {visitedTabs.includes("settings") && (
              <div
                className={
                  activeTab === "settings" ? "animate-tab-fade" : "hidden"
                }
              >
                <SettingsTab
                  prefs={prefs}
                  onUpdatePrefs={updateSitePrefs}
                  onResetPrefs={resetSitePrefs}
                  accounts={snapshot.accounts ?? []}
                  ingredientCatalog={ingredientCatalog}
                  ingredientSettings={ingredientSettings}
                  onSaveIngredientItem={handleSaveIngredientItem}
                  onQuickUpdateIngredientPrice={handleQuickUpdateIngredientPrice}
                  onDeleteIngredientItem={handleDeleteIngredientItem}
                  onResetIngredientSettings={handleResetIngredientSettings}
                  snapshot={snapshot}
                  onMembersChanged={(members: MemberProfile[]) => {
                    const updatedCurrentUser =
                      members.find((m) => m.id === snapshot.currentUser.id) ??
                      snapshot.currentUser;
                    const next = {
                      ...snapshot,
                      members,
                      currentUser: updatedCurrentUser,
                    };
                    setSnapshot(next);
                    if (snapshot.mode === "demo") saveDemoSnapshot(next);
                  }}
                  onCreateAccount={async (input: {
                    name: string;
                    account_type: AccountType;
                    account_number?: string | null;
                    balance: number;
                    is_primary?: boolean;
                    color?: string;
                    notes?: string | null;
                  }) => {
                    const next = await createAccountAction(snapshot, input);
                    setSnapshot(next);
                  }}
                  onUpdateAccount={async (accountId, updates) => {
                    const next = await updateAccountAction(
                      snapshot,
                      accountId,
                      updates
                    );
                    setSnapshot(next);
                  }}
                  onDeleteAccount={async (accountId) => {
                    const next = await deleteAccountAction(snapshot, accountId);
                    setSnapshot(next);
                  }}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Floating Pill Dock — sembunyikan saat keyboard aktif agar tidak menutupi input */}
      <nav
        aria-label="Navigasi utama mobile"
        className={`fixed inset-x-2 bottom-7 z-30 flex items-center justify-center gap-2 transition-all duration-200 md:hidden ${keyboardOpen
          ? "pointer-events-none translate-y-24 opacity-0"
          : "translate-y-0 opacity-100"
          }`}
      >
        <div className="relative flex items-center gap-1 rounded-full bg-[var(--theme-nav-bg)] p-1.5 shadow-xl shadow-black/20 ring-1 ring-white/10">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 top-1.5 rounded-full bg-[var(--theme-nav-active)] shadow-sm transition-[left,width] duration-350 ease-[cubic-bezier(0.34,1.45,0.64,1)]"
            style={{
              left: pillPos.left,
              width: pillPos.width,
            }}
          />

          {(
            [
              {
                id: "dashboard" as const,
                label: "Beranda",
                icon: <LayoutDashboard className="h-[18px] w-[18px] shrink-0" />,
              },
              {
                id: "budget" as const,
                label: "Keuangan",
                icon: <Wallet className="h-[18px] w-[18px] shrink-0" />,
              },
              {
                id: "reminders" as const,
                label: "Agenda",
                icon: <BellRing className="h-[18px] w-[18px] shrink-0" />,
              },
              {
                id: "meals" as const,
                label: "Menu",
                icon: <CalendarDays className="h-[18px] w-[18px] shrink-0" />,
              },
              {
                id: "grocery" as const,
                label: "Belanja",
                icon: <ShoppingBasket className="h-[18px] w-[18px] shrink-0" />,
              },
              {
                id: "assistant" as const,
                label: "AI",
                icon: <Bot className="h-[18px] w-[18px] shrink-0" />,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  mobileTabRefs.current[tab.id] = el;
                }}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`relative z-10 flex items-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition-colors duration-200 ${active
                  ? "px-3.5 text-white"
                  : "px-2.5 max-[374px]:px-2 text-[var(--theme-nav-muted)] hover:text-white"
                  }`}
                aria-label={tab.label}
              >
                {tab.icon}
                {active && (
                  <span className="whitespace-nowrap">{tab.label}</span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleOpenQuickAdd({ type: "expense" })}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--theme-nav-active)] text-white shadow-xl shadow-black/20 ring-2 ring-[var(--theme-bg)]"
          aria-label="Catat transaksi cepat"
        >
          <Plus className="h-5 w-5" />
        </button>
      </nav>

      {/* Quick Transaction Centered Modal */}
      <QuickTxModal
        key={`${txModalState.open}-${txModalState.type}-${txModalState.categoryId}-${txModalState.amount}-${txModalState.title}`}
        open={txModalState.open}
        onClose={() => setTxModalState((s) => ({ ...s, open: false }))}
        categories={snapshot.categories}
        accounts={snapshot.accounts ?? []}
        initialType={txModalState.type}
        initialCategoryId={txModalState.categoryId}
        initialAmount={txModalState.amount}
        initialTitle={txModalState.title}
        onSubmit={async (payload) => {
          const next = await createTransactionAction(snapshot, payload);
          setSnapshot(next);
        }}
      />

      {/* Recipe Detail Modal */}
      {activeRecipe && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setActiveRecipe(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-[var(--theme-border)] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-[var(--theme-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--theme-soft-text)]">
                    Hari ke-{activeRecipe.day_number} •{" "}
                    {activeRecipe.slot === "pagi"
                      ? "Masak Pagi / Siang"
                      : "Masak Malam / Sore"}
                  </span>
                  <h3 className="mt-2 font-display text-xl text-[var(--theme-ink)]">
                    {activeRecipe.dish_title}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--theme-muted)]">
                    Estimasi bahan tukang sayur:{" "}
                    {formatRupiah(activeRecipe.estimated_cost)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRecipe(null)}
                  className="rounded-full p-1.5 text-[var(--theme-muted)] hover:bg-[var(--theme-surface-muted)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {activeRecipe.shared_base_note && (
                <div className="mt-4 rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/50 p-3.5 text-xs text-[var(--theme-soft-text)]">
                  <strong>Belanja pagi:</strong>{" "}
                  {formatSharedBaseNote(activeRecipe.shared_base_note)}
                </div>
              )}

              <div className="mt-4">
                <h4 className="text-xs font-bold text-[var(--theme-muted)]">
                  Bahan yang dibutuhkan
                </h4>
                <div className="mt-2 overflow-hidden rounded-2xl border border-[var(--theme-border)]">
                  <table className="w-full text-left text-xs">
                    <tbody className="divide-y divide-[var(--theme-border)]">
                      {activeRecipe.ingredients.map((ing, i) => (
                        <tr key={i} className="bg-[var(--theme-surface-muted)]">
                          <td className="px-3.5 py-2.5 font-semibold text-[var(--theme-ink)]">
                            {ing.name}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-bold text-[var(--theme-primary)]">
                            {ing.qty} {ing.unit}
                          </td>
                          <td className="px-3.5 py-2.5 text-right tabular-nums text-[var(--theme-muted)]">
                            ~{formatRupiah(ing.est_price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-4">
                <h4 className="text-xs font-bold text-[var(--theme-muted)]">
                  Cara memasak praktis
                </h4>
                <ol className="mt-2 space-y-2">
                  {activeRecipe.steps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex gap-2.5 text-xs leading-relaxed text-[var(--theme-ink)]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--theme-primary)] text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
