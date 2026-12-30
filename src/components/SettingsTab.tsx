"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Landmark,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Smartphone,
  Tags,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AccountManagerSection } from "@/components/AccountManagerSection";
import { AdminMembersTab } from "@/components/AdminMembersTab";
import { ModalPortal } from "@/components/ModalPortal";
import { SiteIcon } from "@/components/SiteIcon";
import { formatCompactRupiah, formatRupiah } from "@/lib/format";
import type {
  IngredientCatalogEntry,
  IngredientPriceSettings,
} from "@/lib/ingredient-prices";
import {
  DEFAULT_SITE_PREFERENCES,
  type CardDensityId,
  type FontScaleId,
  type SiteIconId,
  type SitePreferences,
} from "@/lib/theme";
import type {
  AccountType,
  FinancialAccount,
  GroceryCategory,
  MemberProfile,
  PlannerSnapshot,
} from "@/types/planner";

type SettingsSection = "website" | "accounts" | "prices" | "members" | "android";

const emptySubscribe = () => () => {};

interface SettingsTabProps {
  prefs: SitePreferences;
  onUpdatePrefs: (next: Partial<SitePreferences>) => void;
  onResetPrefs: () => void;
  accounts: FinancialAccount[];
  onCreateAccount: (input: {
    name: string;
    account_type: AccountType;
    account_number?: string | null;
    balance: number;
    is_primary?: boolean;
    color?: string;
    notes?: string | null;
  }) => Promise<void>;
  onUpdateAccount: (
    accountId: string,
    updates: {
      name?: string;
      account_type?: AccountType;
      account_number?: string | null;
      balance?: number;
      is_primary?: boolean;
      notes?: string | null;
    }
  ) => Promise<void>;
  onDeleteAccount: (accountId: string) => Promise<void>;
  ingredientCatalog: IngredientCatalogEntry[];
  ingredientSettings: IngredientPriceSettings;
  onSaveIngredientItem: (payload: {
    mode: "add" | "edit";
    itemKey?: string;
    isCustom?: boolean;
    name: string;
    unit: string;
    category: GroceryCategory;
    unitPrice: number;
  }) => void;
  onQuickUpdateIngredientPrice: (
    item: IngredientCatalogEntry,
    unitPrice: number | null
  ) => void;
  onDeleteIngredientItem: (item: IngredientCatalogEntry) => void;
  onResetIngredientSettings: () => void;
  snapshot: PlannerSnapshot;
  onMembersChanged: (members: MemberProfile[]) => void;
}

const SITE_ICONS: Array<{ id: SiteIconId; label: string }> = [
  { id: "house-planner", label: "Rumah Planner" },
  { id: "home-warm", label: "Rumah Hangat" },
  { id: "calendar-home", label: "Kalender" },
  { id: "wallet-home", label: "Keuangan" },
  { id: "utensils-home", label: "Dapur" },
  { id: "sparkles-home", label: "Keluarga" },
];

const CATEGORY_BADGE: Record<
  GroceryCategory,
  { label: string; dot: string; pill: string }
> = {
  lauk: {
    label: "Lauk",
    dot: "bg-[#C98A2C]",
    pill: "bg-[#FBF3E4] text-[#9A6B21]",
  },
  sayur: {
    label: "Sayur",
    dot: "bg-[#3D6B52]",
    pill: "bg-[#E7EFE9] text-[#284B38]",
  },
  bumbu: {
    label: "Bumbu",
    dot: "bg-[#4A6FA5]",
    pill: "bg-[#EAF0F7] text-[#2F4F7A]",
  },
};

const QUICK_UNITS = ["ikat", "butir", "buah", "papan", "ekor", "bungkus", "kg", "liter"];

export function SettingsTab({
  prefs,
  onUpdatePrefs,
  onResetPrefs,
  accounts,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
  ingredientCatalog,
  ingredientSettings,
  onSaveIngredientItem,
  onQuickUpdateIngredientPrice,
  onDeleteIngredientItem,
  onResetIngredientSettings,
  snapshot,
  onMembersChanged,
}: SettingsTabProps) {
  const isSuperAdmin = snapshot.currentUser.role === "super_admin";
  const memberCount = snapshot.members.length;
  const [activeSection, setActiveSection] = useState<SettingsSection | null>(
    null
  );
  const [priceQuery, setPriceQuery] = useState("");
  const [priceCat, setPriceCat] = useState<"all" | GroceryCategory>("all");

  // Modal Tambah / Edit Bahan Masak
  const [ingModalMode, setIngModalMode] = useState<"add" | "edit" | null>(null);
  const [editingIng, setEditingIng] = useState<IngredientCatalogEntry | null>(
    null
  );
  const [ingName, setIngName] = useState("");
  const [ingUnit, setIngUnit] = useState("ikat");
  const [ingCategory, setIngCategory] = useState<GroceryCategory>("sayur");
  const [ingPriceStr, setIngPriceStr] = useState("");
  const [ingError, setIngError] = useState<string | null>(null);
  const [copiedServerUrl, setCopiedServerUrl] = useState(false);

  const serverOrigin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ""
  );

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.balance),
    0
  );
  const hasCustomizations =
    Object.keys(ingredientSettings.overrides).length > 0 ||
    ingredientSettings.customItems.length > 0;
  const customizedCount =
    ingredientCatalog.filter((i) => i.isModified || i.isCustom).length;

  const filteredIngredients = ingredientCatalog.filter((item) => {
    if (priceCat !== "all" && item.category !== priceCat) return false;
    if (
      priceQuery.trim() &&
      !item.name.toLowerCase().includes(priceQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  function openAddIngredientModal() {
    setIngError(null);
    setEditingIng(null);
    setIngName("");
    setIngUnit("ikat");
    setIngCategory(priceCat === "all" ? "sayur" : priceCat);
    setIngPriceStr("");
    setIngModalMode("add");
  }

  function openEditIngredientModal(item: IngredientCatalogEntry) {
    setIngError(null);
    setEditingIng(item);
    setIngName(item.name);
    setIngUnit(item.unit);
    setIngCategory(item.category);
    setIngPriceStr(String(item.activeUnitPrice));
    setIngModalMode("edit");
  }

  function closeIngredientModal() {
    setIngModalMode(null);
    setEditingIng(null);
  }

  function handleSubmitIngredientModal(e: React.FormEvent) {
    e.preventDefault();
    setIngError(null);
    const cleanName = ingName.trim();
    const cleanUnit = ingUnit.trim();
    const parsedPrice = Number(ingPriceStr.replace(/\D/g, "")) || 0;

    if (!cleanName || !cleanUnit) {
      setIngError("Nama bahan dan satuan wajib diisi.");
      return;
    }

    if (ingModalMode === "add") {
      onSaveIngredientItem({
        mode: "add",
        name: cleanName,
        unit: cleanUnit,
        category: ingCategory,
        unitPrice: parsedPrice,
      });
    } else if (ingModalMode === "edit" && editingIng) {
      onSaveIngredientItem({
        mode: "edit",
        itemKey: editingIng.itemKey,
        isCustom: editingIng.isCustom,
        name: cleanName,
        unit: cleanUnit,
        category: ingCategory,
        unitPrice: parsedPrice,
      });
    }
    closeIngredientModal();
  }

  const sectionTitleMap: Record<SettingsSection, string> = {
    website: "Identitas & Tampilan Website",
    accounts: "Akun Rekening & Saldo",
    prices: "Penyesuaian Harga Bahan",
    members: "Anggota Keluarga (Super Admin)",
    android: "Aplikasi Android (.apk)",
  };

  return (
    <div className="space-y-4">
      {/* Tampilan Utama: List Menu Kategori Pengaturan yang Ringan */}
      {activeSection === null && (
        <div key="settings-menu" className="animate-tab-fade space-y-4">
          <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
            <Image
              src="/assets/watercolor-wash.jpg"
              alt=""
              width={900}
              height={400}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
            />
            <Image
              src="/assets/botanical-line.png"
              alt=""
              width={333}
              height={683}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-8 right-2 h-36 w-auto select-none opacity-25"
            />

            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--theme-primary)] text-white shadow-xs">
                <Settings2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
                  Pengaturan{" "}
                  <span className="italic text-[var(--theme-primary)]">
                    Aplikasi
                  </span>
                </h2>
                <p className="font-handwriting text-xs text-[var(--theme-muted)] sm:text-sm">
                  Pilih kategori pengaturan yang ingin Anda kelola
                </p>
              </div>
            </div>
          </section>

          <section className="card-elevated card-flush overflow-hidden rounded-[24px] divide-y divide-[var(--theme-border)]/70">
            <button
              type="button"
              onClick={() => setActiveSection("website")}
              className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-[var(--theme-surface-muted)] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--theme-soft)] text-[var(--theme-primary)]">
                  <SiteIcon iconId={prefs.siteIcon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--theme-ink)]">
                    Tampilan, Ukuran &amp; Identitas Website
                  </p>
                  <p className="truncate text-xs text-[var(--theme-muted)]">
                    {prefs.siteName} • Ukuran font, kartu, tagline &amp; ikon
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--theme-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSection("accounts")}
              className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-[var(--theme-surface-muted)] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FBF3E4] text-[#9A6B21]">
                  <Landmark className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--theme-ink)]">
                    Akun Rekening &amp; Pengaturan Saldo
                  </p>
                  <p className="truncate text-xs text-[var(--theme-muted)]">
                    {accounts.length} rekening • Total{" "}
                    {formatCompactRupiah(totalBalance)}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--theme-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSection("prices")}
              className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-[var(--theme-surface-muted)] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3ED] text-[#284B38]">
                  <Tags className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--theme-ink)]">
                    Penyesuaian Harga Bahan Masak
                  </p>
                  <p className="truncate text-xs text-[var(--theme-muted)]">
                    {ingredientCatalog.length} bahan •{" "}
                    {customizedCount > 0
                      ? `${customizedCount} disesuaikan`
                      : "Tambah, edit & sesuaikan harga"}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--theme-muted)]" />
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setActiveSection("members")}
                className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-[var(--theme-surface-muted)] sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E6EFF8] text-[#2F5D8C]">
                    <Users className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--theme-ink)]">
                      Kelola Anggota Keluarga
                    </p>
                    <p className="truncate text-xs text-[var(--theme-muted)]">
                      {memberCount} akun terdaftar • Khusus Super Admin
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--theme-muted)]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveSection("android")}
              className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition hover:bg-[var(--theme-surface-muted)] sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E7EFE9] text-[#3D6B52]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--theme-ink)]">
                    Download Aplikasi Android (.apk)
                  </p>
                  <p className="truncate text-xs text-[var(--theme-muted)]">
                    Install langsung ke HP Android • Versi 1.0 (~1.8 MB)
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--theme-muted)]" />
            </button>
          </section>
        </div>
      )}

      {/* Detail Sub-Menu Pengaturan */}
      {activeSection !== null && (
        <div key={activeSection} className="animate-tab-fade space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--theme-border)] bg-white/90 px-3.5 py-2.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveSection(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-soft)] px-3 py-1.5 text-xs font-bold text-[var(--theme-soft-text)] transition hover:opacity-85"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Daftar Pengaturan
            </button>
            <span className="text-xs font-bold text-[var(--theme-ink)]">
              {sectionTitleMap[activeSection]}
            </span>
          </div>

          {/* Kategori 1: Identitas Website */}
          {activeSection === "website" && (
            <section className="card-elevated relative overflow-hidden rounded-[24px] p-5">
              <Image
                src="/assets/botanical-olive.png"
                alt=""
                width={513}
                height={947}
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -right-6 h-52 w-auto select-none opacity-15"
              />

              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg text-[var(--theme-ink)]">
                      Identitas &amp; Ikon Website
                    </h3>
                    <p className="text-[11px] text-[var(--theme-muted)]">
                      Sesuaikan nama rumah tangga, tagline, dan ikon utama
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onResetPrefs}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset bawaan
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                      Nama website / rumah tangga
                    </label>
                    <input
                      type="text"
                      value={prefs.siteName}
                      onChange={(e) =>
                        onUpdatePrefs({ siteName: e.target.value })
                      }
                      placeholder={DEFAULT_SITE_PREFERENCES.siteName}
                      className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                      Subjudul / tagline
                    </label>
                    <input
                      type="text"
                      value={prefs.siteSubtitle}
                      onChange={(e) =>
                        onUpdatePrefs({ siteSubtitle: e.target.value })
                      }
                      placeholder={DEFAULT_SITE_PREFERENCES.siteSubtitle}
                      className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-4 py-2.5 text-sm text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-[var(--theme-muted)]">
                      Kalimat sambutan di beranda
                    </label>
                    <input
                      type="text"
                      value={prefs.heroSubtitle}
                      onChange={(e) =>
                        onUpdatePrefs({ heroSubtitle: e.target.value })
                      }
                      placeholder={DEFAULT_SITE_PREFERENCES.heroSubtitle}
                      className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-4 py-2.5 text-sm text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                    />
                  </div>
                </div>

                {/* Pengaturan Ukuran Font & Kepadatan Kartu */}
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/40 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold text-[var(--theme-ink)]">
                      Ukuran teks / font
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "compact", label: "Ringkas" },
                          { id: "normal", label: "Standar" },
                          { id: "large", label: "Besar" },
                        ] as Array<{ id: FontScaleId; label: string }>
                      ).map((opt) => {
                        const active = prefs.fontScale === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdatePrefs({ fontScale: opt.id })}
                            className={`rounded-xl py-2 text-xs font-bold transition ${
                              active
                                ? "bg-[var(--theme-primary)] text-white shadow-2xs"
                                : "border border-[var(--theme-border)] bg-white text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold text-[var(--theme-ink)]">
                      Ukuran &amp; jarak kartu
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "compact", label: "Ringkas" },
                          { id: "normal", label: "Standar" },
                          { id: "spacious", label: "Lega" },
                        ] as Array<{ id: CardDensityId; label: string }>
                      ).map((opt) => {
                        const active = prefs.cardDensity === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onUpdatePrefs({ cardDensity: opt.id })
                            }
                            className={`rounded-xl py-2 text-xs font-bold transition ${
                              active
                                ? "bg-[var(--theme-primary)] text-white shadow-2xs"
                                : "border border-[var(--theme-border)] bg-white text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-[var(--theme-muted)]">
                    Pilih ikon website
                  </label>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {SITE_ICONS.map((ic) => {
                      const active = prefs.siteIcon === ic.id;
                      return (
                        <button
                          key={ic.id}
                          type="button"
                          onClick={() => onUpdatePrefs({ siteIcon: ic.id })}
                          className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition ${
                            active
                              ? "border-[var(--theme-primary)] bg-[var(--theme-soft)] text-[var(--theme-primary)] shadow-xs"
                              : "border-[var(--theme-border)] bg-white/90 text-[var(--theme-muted)] hover:border-[var(--theme-secondary)]"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                              active
                                ? "bg-[var(--theme-primary)] text-white"
                                : "bg-[var(--theme-surface-muted)] text-[var(--theme-ink)]"
                            }`}
                          >
                            <SiteIcon iconId={ic.id} className="h-5 w-5" />
                          </span>
                          <span className="text-[11px] font-bold">
                            {ic.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Kategori 2: Akun Rekening & Saldo */}
          {activeSection === "accounts" && (
            <AccountManagerSection
              accounts={accounts}
              onCreateAccount={onCreateAccount}
              onUpdateAccount={onUpdateAccount}
              onDeleteAccount={onDeleteAccount}
            />
          )}

          {/* Kategori 3: Penyesuaian Harga Bahan (Tambah, Edit, Hapus + Stepper Harga) */}
          {activeSection === "prices" && (
            <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
              <Image
                src="/assets/watercolor-wash.jpg"
                alt=""
                width={900}
                height={500}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-20 mix-blend-multiply"
              />
              <Image
                src="/assets/botanical-branch.png"
                alt=""
                width={683}
                height={1086}
                aria-hidden="true"
                className="pointer-events-none -right-4 -top-6 absolute h-40 w-auto select-none opacity-15"
              />

              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <h3 className="font-display text-lg text-[var(--theme-ink)] sm:text-xl">
                      Penyesuaian{" "}
                      <span className="italic text-[var(--theme-primary)]">
                        Harga Bahan
                      </span>
                    </h3>
                    <p className="text-[11px] text-[var(--theme-muted)]">
                      Tambah, edit, atau hapus bahan serta sesuaikan harga per
                      satuan
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {hasCustomizations && (
                      <button
                        type="button"
                        onClick={onResetIngredientSettings}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--theme-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Semua
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openAddIngredientModal}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--theme-primary)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--theme-primary-hover)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah Bahan
                    </button>
                  </div>
                </div>

                {/* Pencarian & Filter Kategori */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--theme-muted)]" />
                    <input
                      type="text"
                      value={priceQuery}
                      onChange={(e) => setPriceQuery(e.target.value)}
                      placeholder="Cari nama bahan (misal: Telur, Tempe, Kangkung)..."
                      className="w-full rounded-full border border-[var(--theme-border)] bg-white/95 py-2 pl-9 pr-4 text-xs outline-none focus:border-[var(--theme-primary)]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "lauk", "sayur", "bumbu"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPriceCat(cat)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                          priceCat === cat
                            ? "bg-[var(--theme-primary)] text-white"
                            : "border border-[var(--theme-border)] bg-white/90 text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                        }`}
                      >
                        {cat === "all" ? "Semua" : CATEGORY_BADGE[cat].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Daftar Bahan & Aksi Edit / Hapus / Harga */}
                <div className="space-y-2">
                  {filteredIngredients.map((item) => {
                    const badge = CATEGORY_BADGE[item.category];

                    return (
                      <div
                        key={item.itemKey}
                        className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
                          item.isModified || item.isCustom
                            ? "border-[var(--theme-primary)]/45 bg-white shadow-2xs"
                            : "border-white/90 bg-white/88"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${badge.dot}`}
                            />
                            <p className="text-xs font-extrabold text-[var(--theme-ink)] sm:text-sm">
                              {item.name}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.pill}`}
                            >
                              {badge.label}
                            </span>
                            {item.isCustom && (
                              <span className="rounded-full bg-[#E6EFF8] px-2 py-0.5 text-[10px] font-bold text-[#2F5D8C]">
                                Tambahan
                              </span>
                            )}
                            {item.isModified && !item.isCustom && (
                              <span className="rounded-full bg-[var(--theme-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-soft-text)]">
                                Disesuaikan
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[var(--theme-muted)]">
                            Satuan per <strong>{item.unit}</strong>
                            {!item.isCustom && (
                              <> • Standar {formatRupiah(item.defaultUnitPrice)}</>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                          <div className="relative w-32">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[var(--theme-muted)]">
                              Rp
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={item.activeUnitPrice.toLocaleString(
                                "id-ID"
                              )}
                              onChange={(e) => {
                                const digits = e.target.value.replace(
                                  /\D/g,
                                  ""
                                );
                                const nextVal = digits ? Number(digits) : 0;
                                onQuickUpdateIngredientPrice(item, nextVal);
                              }}
                              className="h-9 w-full rounded-full border border-[var(--theme-border)] bg-white pl-8 pr-3 text-right text-xs font-extrabold tabular-nums text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)]"
                              aria-label={`Harga ${item.name} per ${item.unit}`}
                            />
                          </div>

                          <div className="flex items-center gap-1">
                            {item.isModified && !item.isCustom && (
                              <button
                                type="button"
                                onClick={() =>
                                  onQuickUpdateIngredientPrice(item, null)
                                }
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--theme-border)] bg-white text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                                title="Reset ke harga standar"
                                aria-label={`Reset harga ${item.name}`}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditIngredientModal(item)}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 text-[var(--theme-soft-text)] hover:bg-[var(--theme-soft)]"
                              title="Edit detail bahan"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteIngredientItem(item)}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-100"
                              title="Hapus bahan"
                              aria-label={`Hapus ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filteredIngredients.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-[var(--theme-border)] bg-white/80 py-6 text-center text-xs text-[var(--theme-muted)]">
                      Bahan tidak ditemukan untuk pencarian ini.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Kategori 4: Anggota Keluarga (Khusus Super Admin) */}
          {activeSection === "members" && (
            <AdminMembersTab
              snapshot={snapshot}
              onMembersChanged={onMembersChanged}
            />
          )}

          {/* Kategori 5: Download Aplikasi Android (.apk) */}
          {activeSection === "android" && (
            <section className="card-elevated relative overflow-hidden rounded-[24px] p-5">
              <Image
                src="/assets/watercolor-wash.jpg"
                alt=""
                width={900}
                height={500}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
              />
              <Image
                src="/assets/botanical-blossom.png"
                alt=""
                width={795}
                height={943}
                aria-hidden="true"
                className="pointer-events-none -bottom-10 -right-6 absolute h-48 w-auto select-none opacity-25"
              />

              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--theme-primary)] text-white shadow-xs">
                      <Smartphone className="h-6 w-6" />
                    </span>
                    <div>
                      <h3 className="font-display text-xl text-[var(--theme-ink)]">
                        Planner Rumah Tangga{" "}
                        <span className="italic text-[var(--theme-primary)]">
                          Android
                        </span>
                      </h3>
                      <p className="text-xs text-[var(--theme-muted)]">
                        Versi 1.0 • Signed APK (~1.8 MB) • Mendukung mikrofon AI
                        &amp; simpan poster PNG
                      </p>
                    </div>
                  </div>
                </div>

                <a
                  href="/downloads/planner-rumah-tangga.apk"
                  download="Planner-Rumah-Tangga.apk"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--theme-primary)] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--theme-primary-hover)] sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  Download File .apk (Android)
                </a>

                <div className="rounded-2xl border border-[var(--theme-soft-strong)] bg-white/90 p-4 space-y-2.5">
                  <p className="text-xs font-bold text-[var(--theme-ink)]">
                    Alamat Server Anda Saat Ini
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="flex-1 truncate rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--theme-ink)]">
                      {serverOrigin || "https://alamat-vercel-anda.vercel.app"}
                    </code>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!serverOrigin) return;
                        try {
                          await navigator.clipboard.writeText(serverOrigin);
                          setCopiedServerUrl(true);
                          window.setTimeout(
                            () => setCopiedServerUrl(false),
                            2000
                          );
                        } catch {
                          // ignore clipboard restriction
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-soft)] px-3 py-2 text-xs font-bold text-[var(--theme-soft-text)]"
                    >
                      {copiedServerUrl ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Salin URL
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--theme-muted)]">
                    Masukkan alamat di atas (atau domain Vercel Anda setelah
                    deploy) saat pertama kali membuka aplikasi di HP. Jika ingin
                    mengganti server nanti, cukup tekan tombol <strong>Back</strong>{" "}
                    di beranda aplikasi lalu pilih <strong>Ganti Server</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--theme-border)] bg-white/85 p-4">
                  <p className="mb-2 text-xs font-bold text-[var(--theme-ink)]">
                    Cara install di HP Android:
                  </p>
                  <ol className="space-y-1.5 text-xs text-[var(--theme-muted)]">
                    <li>
                      1. Tekan tombol <strong>Download File .apk</strong> di atas.
                    </li>
                    <li>
                      2. Buka file hasil unduhan, lalu izinkan pemasangan dari
                      sumber browser jika diminta sistem Android.
                    </li>
                    <li>
                      3. Pilih <strong>Install</strong>, buka aplikasi{" "}
                      <strong>Planner Rumah Tangga</strong>, lalu hubungkan ke
                      alamat Wi-Fi lokal atau domain Vercel Anda.
                    </li>
                  </ol>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal Tambah / Edit Bahan Masak via ModalPortal */}
      {ingModalMode && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={closeIngredientModal}
          >
            <form
              onSubmit={handleSubmitIngredientModal}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[28px] border border-[var(--theme-border)] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl text-[var(--theme-ink)]">
                    {ingModalMode === "add"
                      ? "Tambah Bahan Masak"
                      : `Edit Bahan: ${editingIng?.name}`}
                  </h3>
                  <p className="text-xs text-[var(--theme-muted)]">
                    Sesuaikan nama, kategori, satuan &amp; harga per satuan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeIngredientModal}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                  aria-label="Tutup modal bahan"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Nama bahan
                </label>
                <input
                  type="text"
                  value={ingName}
                  onChange={(e) => setIngName(e.target.value)}
                  placeholder="Misal: Ikan nila segar / Minyak goreng"
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Kategori
                  </label>
                  <select
                    value={ingCategory}
                    onChange={(e) =>
                      setIngCategory(e.target.value as GroceryCategory)
                    }
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  >
                    <option value="lauk">Lauk Protein</option>
                    <option value="sayur">Sayuran Segar</option>
                    <option value="bumbu">Bumbu &amp; Pelengkap</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={ingUnit}
                    onChange={(e) => setIngUnit(e.target.value)}
                    placeholder="ikat / butir / kg"
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_UNITS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setIngUnit(u)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      ingUnit.toLowerCase() === u
                        ? "bg-[var(--theme-primary)] text-white"
                        : "border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)]"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Harga per {ingUnit || "satuan"} (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[var(--theme-muted)]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      ingPriceStr
                        ? (
                            Number(ingPriceStr.replace(/\D/g, "")) || 0
                          ).toLocaleString("id-ID")
                        : ""
                    }
                    onChange={(e) => setIngPriceStr(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-3 pl-10 pr-4 text-lg font-extrabold tabular-nums text-[var(--theme-ink)] outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  />
                </div>
              </div>

              {ingError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {ingError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeIngredientModal}
                  className="flex-1 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-3 text-xs font-bold text-[var(--theme-muted)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-2xl bg-[var(--theme-primary)] py-3 text-xs font-bold text-white shadow-sm hover:bg-[var(--theme-primary-hover)]"
                >
                  {ingModalMode === "add" ? "Tambahkan" : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
