import { NextResponse } from "next/server";
import { computeMonthlyBudgetSummary } from "@/lib/budget";
import { formatRupiah, getCurrentPlanDay, getTodayDateString } from "@/lib/format";
import {
  getAllRecipesCatalog,
  getGorenganRecipesCatalog,
  recommendGorenganForMeal,
} from "@/lib/recipes";
import type {
  AiProposedAction,
  BillPayment,
  BudgetCategory,
  HouseholdReminder,
  MealPlanItem,
  TransactionRecord,
} from "@/types/planner";

interface AssistantRequestBody {
  message: string;
  monthKey: string;
  householdName: string;
  categories: BudgetCategory[];
  transactions: TransactionRecord[];
  billPayments: BillPayment[];
  mealPlans: MealPlanItem[];
  reminders: HouseholdReminder[];
}

function parseRupiahFromText(text: string): number | null {
  const rbMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:rb|ribu)/i);
  if (rbMatch) {
    return Math.round(Number(rbMatch[1].replace(",", ".")) * 1000);
  }
  const jtMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta)/i);
  if (jtMatch) {
    return Math.round(Number(jtMatch[1].replace(",", ".")) * 1_000_000);
  }
  const numMatch = text.match(/(?:rp\s*)?(\d{4,9})/i);
  if (numMatch) {
    return Number(numMatch[1]);
  }
  return null;
}

function buildSmartLocalResponse(body: AssistantRequestBody): {
  reply: string;
  actions: AiProposedAction[];
} {
  const q = body.message.toLowerCase();
  const summary = computeMonthlyBudgetSummary(
    body.monthKey,
    body.categories,
    body.transactions,
    body.billPayments
  );
  const todayStr = getTodayDateString();
  const todayDay = getCurrentPlanDay();
  const actions: AiProposedAction[] = [];

  // 1. Jika user ingin menambah pengingat / agenda
  if (
    q.includes("ingatkan") ||
    q.includes("agenda") ||
    q.includes("reminder") ||
    q.includes("jadwal")
  ) {
    const dayMatch = q.match(/(?:tgl|tanggal)\s*(\d{1,2})/i);
    const targetDay = dayMatch
      ? Math.min(31, Math.max(1, Number(dayMatch[1])))
      : Math.min(30, todayDay + 1);
    const targetDate = `${body.monthKey}-${String(targetDay).padStart(2, "0")}`;

    let title = "Pengingat kebutuhan rumah";
    let category: "keuangan" | "rumah" | "belanja" | "keluarga" = "rumah";

    if (q.includes("listrik") || q.includes("bayar") || q.includes("pajak") || q.includes("kontrakan")) {
      category = "keuangan";
      title = q.includes("pajak")
        ? "Bayar pajak / administrasi"
        : q.includes("listrik")
        ? "Beli token / bayar listrik"
        : "Cek & bayar tagihan rutin";
    } else if (q.includes("oli") || q.includes("servis") || q.includes("motor")) {
      category = "rumah";
      title = "Servis & ganti oli motor";
    } else if (q.includes("belanja") || q.includes("sayur") || q.includes("gas") || q.includes("galon")) {
      category = "belanja";
      title = q.includes("gas") ? "Beli gas elpiji & galon" : "Belanja dapur & tukang sayur";
    } else {
      const cleaned = body.message
        .replace(/tolong|buatkan|tambah(?:kan)?|ingatkan|saya|agenda|reminder|di|pada|tanggal\s*\d+|tgl\s*\d+/gi, "")
        .trim();
      if (cleaned.length >= 4) {
        title = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      }
    }

    actions.push({
      id: `act-rem-${Date.now()}`,
      kind: "add_reminder",
      label: `Tambah Agenda: ${title}`,
      description: `Jadwalkan pada tanggal ${targetDate} (kategori ${category}).`,
      title,
      reminderDate: targetDate,
      reminderTime: "08:00",
      category,
      notes: "Rekomendasi dari Asisten AI",
    });

    return {
      reply: `Siap! Saya sudah menyiapkan usulan agenda "${title}" untuk tanggal ${targetDate}. Jika sudah sesuai, klik tombol "Setujui & Terapkan" di bawah agar langsung masuk ke kalender keluarga.`,
      actions,
    };
  }

  // 2. Jika user ingin menambah pos anggaran baru
  if (
    (q.includes("tambah") || q.includes("buat")) &&
    (q.includes("pos") || q.includes("kategori") || q.includes("anggaran"))
  ) {
    const parsedAmount = parseRupiahFromText(body.message) ?? 150000;
    const isGas = q.includes("gas");
    const isDarurat = q.includes("darurat") || q.includes("tabungan");
    const isSusu = q.includes("susu") || q.includes("popok") || q.includes("anak");

    const posName = isGas
      ? "Gas Elpiji & Galon"
      : isDarurat
      ? "Dana Darurat Keluarga"
      : isSusu
      ? "Kebutuhan Anak"
      : "Anggaran Tambahan Keluarga";

    actions.push({
      id: `act-cat-${Date.now()}`,
      kind: "add_category",
      label: `Buat Anggaran Baru: ${posName}`,
      description: `Target bulanan ${formatRupiah(parsedAmount)} (${
        isDarurat ? "Dana cadangan" : "Kebutuhan harian"
      }).`,
      name: posName,
      groupType: isDarurat ? "sinking_fund" : "living",
      monthlyLimit: parsedAmount,
      dueDay: null,
    });

    return {
      reply: `Ide bagus memisahkan anggaran "${posName}". Saya siapkan alokasi awal sebesar ${formatRupiah(
        parsedAmount
      )} per bulan. Anda dapat langsung menyetujuinya di kartu di bawah ini.`,
      actions,
    };
  }

  // 3. Jika user ingin mencatat pengeluaran / pemasukan lewat chat
  if (q.includes("catat") || q.includes("masukkan transaksi") || q.includes("beli ")) {
    const parsedAmount = parseRupiahFromText(body.message) ?? 25000;
    const isIncome = q.includes("gaji") || q.includes("pemasukan") || q.includes("bonus");
    const matchedCat =
      body.categories.find((c) => q.includes(c.name.toLowerCase().split(" ")[0])) ??
      body.categories.find((c) =>
        q.includes("sayur") || q.includes("ikan") || q.includes("telur")
          ? c.name.toLowerCase().includes("sayur")
          : q.includes("bensin")
          ? c.name.toLowerCase().includes("bensin")
          : q.includes("oli") || q.includes("servis")
          ? c.name.toLowerCase().includes("servis")
          : false
      ) ??
      body.categories[0];

    actions.push({
      id: `act-tx-${Date.now()}`,
      kind: "add_transaction",
      label: `Catat ${isIncome ? "Pemasukan" : "Pengeluaran"}: ${formatRupiah(
        parsedAmount
      )}`,
      description: isIncome
        ? `Pemasukan pada ${todayStr}`
        : `Anggaran ${matchedCat?.name ?? "Umum"} pada ${todayStr}`,
      txType: isIncome ? "income" : "expense",
      title: isIncome
        ? "Pemasukan Tambahan"
        : matchedCat
        ? `Belanja ${matchedCat.name}`
        : "Pengeluaran Harian",
      amount: parsedAmount,
      categoryId: isIncome ? null : matchedCat?.id ?? null,
      transactionDate: todayStr,
      notes: "Dicatat lewat Asisten AI",
    });

    return {
      reply: `Saya bantu siapkan catatan ${
        isIncome ? "pemasukan" : `pengeluaran di anggaran ${matchedCat?.name ?? "Umum"}`
      } sebesar ${formatRupiah(
        parsedAmount
      )}. Klik "Setujui & Terapkan" jika nominalnya sudah benar.`,
      actions,
    };
  }

  // 4. Jika user membahas menu 30 hari, resep, gorengan, atau belanja sayur
  if (
    q.includes("menu") ||
    q.includes("masak") ||
    q.includes("resep") ||
    q.includes("sayur") ||
    q.includes("lauk") ||
    q.includes("gorengan") ||
    q.includes("bakwan") ||
    q.includes("mendoan") ||
    q.includes("perkedel") ||
    q.includes("tahu isi") ||
    q.includes("ikan") ||
    q.includes("telur") ||
    q.includes("tempe") ||
    q.includes("tahu")
  ) {
    const catalog = getAllRecipesCatalog();
    const gorengans = getGorenganRecipesCatalog();
    const monthMeals = body.mealPlans.filter(
      (m) => m.plan_month === body.monthKey
    );
    const todayPagi = monthMeals.find(
      (m) => m.day_number === todayDay && m.slot === "pagi"
    );
    const todayMalam = monthMeals.find(
      (m) => m.day_number === todayDay && m.slot === "malam"
    );
    const targetForGorengan =
      q.includes("malam") && todayMalam
        ? todayMalam
        : todayPagi ?? todayMalam;

    const pickedGorengan =
      gorengans.find((g) =>
        q.includes("jagung")
          ? g.id.includes("jagung")
          : q.includes("mendoan")
          ? g.id.includes("mendoan")
          : q.includes("tahu isi")
          ? g.id.includes("tahu-isi")
          : q.includes("perkedel")
          ? g.id.includes("perkedel")
          : q.includes("bakwan")
          ? g.id.includes("bakwan-sayur")
          : false
      ) ??
      (targetForGorengan
        ? recommendGorenganForMeal(targetForGorengan)
        : gorengans[0]);

    if (targetForGorengan && pickedGorengan) {
      actions.push({
        id: `act-gorengan-${Date.now()}`,
        kind: "add_gorengan_side",
        label: `Tambah Lauk Gorengan AI: ${pickedGorengan.dish_title}`,
        description: `Tambahkan ke menu ${
          targetForGorengan.slot === "pagi" ? "Pagi" : "Malam"
        } Hari ke-${todayDay} (+${formatRupiah(pickedGorengan.estimated_cost)})`,
        dayNumber: todayDay,
        slot: targetForGorengan.slot,
        recipeId: pickedGorengan.id,
        dishTitle: pickedGorengan.dish_title,
      });
    }

    const preferred =
      catalog.find((r) =>
        q.includes("ikan")
          ? r.protein_type === "ikan"
          : q.includes("kuah")
          ? r.veggie_style === "kuah"
          : q.includes("tumis")
          ? r.veggie_style === "tumis"
          : r.protein_type === "telur" || r.protein_type === "tempe"
      ) ?? catalog[0];

    const totalEst = monthMeals.reduce(
      (acc, m) => acc + Number(m.estimated_cost),
      0
    );
    const sayurCat = body.categories.find((c) =>
      c.name.toLowerCase().includes("sayur")
    );

    if (preferred && !q.includes("gorengan")) {
      actions.push({
        id: `act-swap-${Date.now()}`,
        kind: "swap_meal",
        label: `Tukar Menu Malam Hari ke-${todayDay}`,
        description: `Ganti ke "${preferred.dish_title}" (~${formatRupiah(
          preferred.estimated_cost
        )})`,
        dayNumber: todayDay,
        slot: "malam",
        recipeId: preferred.id,
        dishTitle: preferred.dish_title,
      });
    }

    actions.push({
      id: `act-regen-${Date.now() + 1}`,
      kind: "regenerate_meals",
      label: "Susun Ulang Menu 30 Hari + Gorengan AI",
      description:
        "Acak kombinasi baru Telur, Tahu, Tempe, Ikan + Tumis, Kuah & Lauk Gorengan praktis.",
      seedOffset: (todayDay % 9) + 2,
      preferenceNote: body.message,
    });

    if (sayurCat && totalEst > 0 && Math.abs(totalEst - sayurCat.monthly_limit) > 100000) {
      actions.push({
        id: `act-sync-sayur-${Date.now() + 2}`,
        kind: "update_category_budget",
        label: `Sesuaikan Pagu ${sayurCat.name}`,
        description: `Selaraskan pagu ke estimasi menu 30 hari: ${formatRupiah(
          Math.ceil(totalEst / 10000) * 10000
        )}`,
        categoryId: sayurCat.id,
        categoryName: sayurCat.name,
        newLimit: Math.ceil(totalEst / 10000) * 10000,
        dueDay: sayurCat.due_day,
      });
    }

    return {
      reply: q.includes("gorengan") || q.includes("bakwan") || q.includes("mendoan")
        ? `Untuk pelengkap menu hari ke-${todayDay}, saya merekomendasikan lauk gorengan **${pickedGorengan.dish_title}** (~${formatRupiah(
            pickedGorengan.estimated_cost
          )}) karena bahannya searah dengan belanja tukang sayur pagi. Anda bisa langsung menekan "Setujui & Terapkan" untuk menambahkannya ke menu hari ini.`
        : `Total estimasi menu masak 30 hari saat ini sekitar ${formatRupiah(
            totalEst
          )} (${formatRupiah(
            Math.round(totalEst / 30)
          )}/hari) untuk 2x masak sehari. Saya juga menyertakan opsi tambah lauk gorengan (${pickedGorengan.dish_title}) yang cocok dengan menu hari ini:`,
      actions,
    };
  }

  // 5. Default / Audit Menyeluruh Keuangan, Tagihan, Menu & Agenda
  const unpaidBills = summary.categoryStatuses.filter(
    (cs) => cs.category.group_type === "fixed_bill" && !cs.billPayment?.is_paid
  );
  const overCats = summary.categoryStatuses.filter((cs) => cs.remaining < 0);

  if (summary.unallocatedIncome >= 100000) {
    const servisCat = body.categories.find((c) =>
      c.name.toLowerCase().includes("servis")
    );
    const allocAmount = Math.min(300000, Math.floor(summary.unallocatedIncome / 2));
    if (servisCat) {
      actions.push({
        id: `act-boost-servis-${Date.now()}`,
        kind: "update_category_budget",
        label: `Tambah Dana Cadangan ${servisCat.name}`,
        description: `Naikkan pagu menjadi ${formatRupiah(
          servisCat.monthly_limit + 50000
        )} dari sisa pemasukan yang belum dialokasikan.`,
        categoryId: servisCat.id,
        categoryName: servisCat.name,
        newLimit: servisCat.monthly_limit + 50000,
        dueDay: servisCat.due_day,
      });
    }
    actions.push({
      id: `act-add-darurat-${Date.now() + 1}`,
      kind: "add_category",
      label: "Buat Anggaran Tabungan / Dana Darurat",
      description: `Alokasikan ${formatRupiah(
        allocAmount
      )} dari sisa pemasukan yang belum dialokasikan.`,
      name: "Tabungan / Dana Darurat",
      groupType: "sinking_fund",
      monthlyLimit: allocAmount,
      dueDay: null,
    });
  }

  if (unpaidBills.length > 0) {
    const nextBill = unpaidBills[0].category;
    const dueDay = nextBill.due_day ?? 15;
    actions.push({
      id: `act-rem-bill-${Date.now() + 2}`,
      kind: "add_reminder",
      label: `Pasang Pengingat: ${nextBill.name}`,
      description: `Pengingat jatuh tempo tanggal ${dueDay} (${formatRupiah(
        nextBill.monthly_limit
      )}) agar tidak terlewat.`,
      title: `Bayar ${nextBill.name} (${formatRupiah(nextBill.monthly_limit)})`,
      reminderDate: `${body.monthKey}-${String(dueDay).padStart(2, "0")}`,
      reminderTime: "09:00",
      category: "keuangan",
      notes: "Rekomendasi pengingat tagihan wajib",
    });
  }

  for (const oc of overCats.slice(0, 1)) {
    const suggested = Math.ceil((oc.spent + 50000) / 50000) * 50000;
    actions.push({
      id: `act-fix-over-${Date.now() + 3}`,
      kind: "update_category_budget",
      label: `Sesuaikan Pagu ${oc.category.name}`,
      description: `Realisasi saat ini sudah ${formatRupiah(
        oc.spent
      )}. Naikkan pagu ke ${formatRupiah(suggested)} agar lebih realistis.`,
      categoryId: oc.category.id,
      categoryName: oc.category.name,
      newLimit: suggested,
      dueDay: oc.category.due_day,
    });
  }

  const displayHousehold = body.householdName.trim() || "keluarga Anda";
  const evalTarget = /^rumah\s+tangga\b/i.test(displayHousehold)
    ? displayHousehold
    : `rumah tangga ${displayHousehold}`;

  const lines: string[] = [
    `Berikut evaluasi kondisi ${evalTarget} bulan ini:`,
    `• Pemasukan: ${formatRupiah(summary.totalIncome)} | Pengeluaran: ${formatRupiah(summary.totalExpense)}`,
    `• Saldo aman dibelanjakan: ${formatRupiah(summary.safeToSpend)}`,
    `• Tagihan wajib belum lunas: ${unpaidBills.length} item`,
  ];

  if (summary.unallocatedIncome > 0) {
    lines.push(
      `• Ada sisa pemasukan ${formatRupiah(
        summary.unallocatedIncome
      )} yang belum dialokasikan ke anggaran tabungan/cadangan.`
    );
  }
  if (overCats.length > 0) {
    lines.push(
      `• Perhatian: anggaran ${overCats
        .map((c) => c.category.name)
        .join(", ")} sudah melebihi pagu.`
    );
  }
  lines.push(
    "",
    "Anda bisa langsung menyetujui rekomendasi tindakan di bawah ini, atau ketik permintaan spesifik seperti \"ingatkan bayar listrik tanggal 15\", \"buat anggaran gas 100rb\", atau \"rekomendasi menu ikan\"."
  );

  return {
    reply: lines.join("\n"),
    actions,
  };
}

function humanizeAssistantReply(raw: string): string {
  return raw
    .replace(/`?(safeToSpend|safe_to_spend)`?/gi, "saldo aman setelah tagihan wajib")
    .replace(
      /`?(unallocatedIncome|unallocated_income)`?/gi,
      "sisa dana yang belum dialokasikan ke anggaran"
    )
    .replace(/`?(totalIncome|total_income)`?/gi, "total pemasukan")
    .replace(/`?(totalExpense|total_expense)`?/gi, "total pengeluaran")
    .replace(/`?(monthly_limit|monthlyLimit)`?/gi, "target anggaran bulanan")
    .replace(/`?(is_bill_paid|isBillPaid)`?/gi, "status lunas tagihan")
    .replace(/`/g, "")
    .trim();
}

async function tryGeminiAssistant(
  body: AssistantRequestBody
): Promise<{ reply: string; actions: AiProposedAction[] } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const summary = computeMonthlyBudgetSummary(
    body.monthKey,
    body.categories,
    body.transactions,
    body.billPayments
  );

  const catalog = getAllRecipesCatalog().map((r) => ({
    id: r.id,
    dish_title: r.dish_title,
    protein_type: r.protein_type,
    veggie_style: r.veggie_style,
    estimated_cost: r.estimated_cost,
  }));

  const contextPayload = {
    bulanRencana: body.monthKey,
    tanggalHariIni: getTodayDateString(),
    hariMenuKe: getCurrentPlanDay(),
    ringkasanKeuanganBulanIni: {
      totalPemasukan: summary.totalIncome,
      totalPengeluaran: summary.totalExpense,
      saldoAmanSetelahTagihanWajib: summary.safeToSpend,
      sisaDanaBelumDialokasikan: summary.unallocatedIncome,
      totalTagihanWajibBelumDibayar: summary.unpaidBillsAmount,
    },
    daftarPosAnggaran: summary.categoryStatuses.map((cs) => ({
      id: cs.category.id,
      namaPos: cs.category.name,
      kelompok: cs.category.group_type,
      targetBulanan: cs.category.monthly_limit,
      sudahTerpakai: cs.spent,
      tanggalJatuhTempo: cs.category.due_day,
      sudahLunas: cs.billPayment?.is_paid ?? false,
    })),
    daftarAgenda: body.reminders.slice(0, 12),
    pilihanMenuUntukTukar: catalog.slice(0, 15),
    pilihanGorengan: getGorenganRecipesCatalog(),
  };

  const systemPrompt = `Kamu adalah Asisten Perencanaan Rumah Tangga (suami & istri di Indonesia).
Jawab dengan bahasa Indonesia yang hangat, jelas, praktis, dan berikan rekomendasi nyata.
Jika ada perubahan atau penambahan yang perlu disetujui user terlebih dahulu (mengubah target anggaran, menambah anggaran baru, mencatat transaksi, menambah pengingat agenda, menukar menu, menambahkan lauk gorengan rekomendasi AI, atau menyusun ulang menu 30 hari), masukkan ke array "actions".

ATURAN BAHASA WAJIB UNTUK FIELD "reply":
- Gunakan bahasa Indonesia sehari-hari yang mudah dipahami keluarga (contoh: "saldo aman setelah tagihan wajib", "sisa dana yang belum dialokasikan ke anggaran").
- DILARANG KERAS menyebut nama field teknis/kode bahasa Inggris seperti safeToSpend, unallocatedIncome, totalIncome, monthly_limit, categoryId, is_bill_paid, atau tanda backtick (\`) di dalam "reply".
- Jelaskan angka negatif dengan kalimat membumi, misalnya: "saldo aman saat ini masih minus Rp 2,1 juta karena 4 tagihan wajib belum dibayar dan pemasukan bulan ini belum dicatat."

Konteks data rumah tangga saat ini:
${JSON.stringify(contextPayload)}

Keluarkan HANYA JSON valid dengan format:
{
  "reply": "Penjelasan dan rekomendasi Anda dalam bahasa Indonesia tanpa istilah teknis/kode",
  "actions": [
    // Boleh kosong [] atau berisi salah satu bentuk:
    // {"id":"a1","kind":"update_category_budget","label":"...","description":"...","categoryId":"...","categoryName":"...","newLimit":500000,"dueDay":null}
    // {"id":"a2","kind":"add_category","label":"...","description":"...","name":"...","groupType":"living"|"fixed_bill"|"sinking_fund","monthlyLimit":200000,"dueDay":null}
    // {"id":"a3","kind":"add_transaction","label":"...","description":"...","txType":"expense"|"income","title":"...","amount":50000,"categoryId":"..."|null,"transactionDate":"YYYY-MM-DD","notes":"..."}
    // {"id":"a4","kind":"add_reminder","label":"...","description":"...","title":"...","reminderDate":"YYYY-MM-DD","reminderTime":"09:00","category":"keuangan"|"rumah"|"belanja"|"keluarga","notes":"..."}
    // {"id":"a5","kind":"swap_meal","label":"...","description":"...","dayNumber":1,"slot":"pagi"|"malam","recipeId":"...","dishTitle":"..."}
    // {"id":"a6","kind":"add_gorengan_side","label":"...","description":"...","dayNumber":1,"slot":"pagi"|"malam","recipeId":"...","dishTitle":"..."}
    // {"id":"a7","kind":"regenerate_meals","label":"...","description":"...","seedOffset":3,"preferenceNote":"..."}
  ]
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: systemPrompt },
                { text: `Pertanyaan / instruksi user: ${body.message}` },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.5,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    if (typeof parsed?.reply !== "string") return null;

    return {
      reply: humanizeAssistantReply(parsed.reply),
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | AssistantRequestBody
    | null;

  if (!body || !body.message?.trim()) {
    return NextResponse.json(
      { error: "Pesan diskusi tidak boleh kosong." },
      { status: 400 }
    );
  }

  const geminiResult = await tryGeminiAssistant(body);
  if (geminiResult) {
    return NextResponse.json({
      source: "gemini",
      reply: geminiResult.reply,
      actions: geminiResult.actions,
    });
  }

  const smartResult = buildSmartLocalResponse(body);
  return NextResponse.json({
    source: "smart_advisor",
    reply: smartResult.reply,
    actions: smartResult.actions,
  });
}
