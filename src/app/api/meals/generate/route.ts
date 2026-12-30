import { NextResponse } from "next/server";
import { generate30DayMealPlan } from "@/lib/recipes";
import type { MealPlanItem } from "@/types/planner";

async function tryGenerateWithGemini(
  householdId: string,
  planMonth: string,
  preferenceNote: string,
  includeGorengan: boolean
): Promise<MealPlanItem[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const gorenganRule = includeGorengan
    ? "6. WAJIB menyisipkan lauk gorengan rumahan praktis (seperti Bakwan Sayur, Bakwan Jagung, Tempe Mendoan, Tahu Isi, atau Perkedel Tahu) sebagai pelengkap pada menu harian terutama yang berkuah."
    : "";

  const prompt = `Kamu adalah perencana menu masakan rumahan Indonesia untuk keluarga.
Buatkan rencana menu 30 hari (day_number 1 sampai 30), masing-masing 2 kali masak sehari ("pagi" dan "malam").
ATURAN WAJIB:
1. Lauk HANYA boleh dari: telur, tahu, tempe, ikan (kembung, tongkol, lele, nila, pindang, teri), serta gorengan rumahan (bakwan, mendoan, tahu isi, perkedel).
2. Sayur HANYA boleh model: tumis atau kuah (sop, bening, lodeh, asem).
3. Belanja dilakukan 1 kali pagi hari di tukang sayur keliling. Jadi menu "pagi" dan "malam" di hari yang sama HARUS berbagi bahan belanja utama yang mirip (hanya beda olahan/bumbu).
4. Semua bahan harus mudah didapat di tukang sayur Indonesia.
5. Preferensi tambahan keluarga: ${preferenceNote || "Hemat, praktis, ramah anak, bervariasi"}.
${gorenganRule}

Keluarkan HANYA JSON valid berbentuk array berisi 60 objek (30 hari x 2 slot) dengan format persis:
[
  {
    "day_number": 1,
    "slot": "pagi",
    "dish_title": "Nama Masakan",
    "protein_type": "telur" | "tahu" | "tempe" | "ikan" | "kombinasi",
    "veggie_style": "tumis" | "kuah",
    "shared_base_note": "Catatan singkat bahan belanja pagi bersama untuk hari itu",
    "estimated_cost": 15000,
    "ingredients": [
      {"name": "Telur ayam", "qty": 4, "unit": "butir", "category": "lauk", "est_price": 8000}
    ],
    "steps": ["Langkah 1", "Langkah 2"]
  }
]`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed) || parsed.length < 20) return null;

    return parsed.slice(0, 60).map((item, index) => {
      const dayNumber = Math.min(30, Math.max(1, Number(item.day_number) || Math.floor(index / 2) + 1));
      const slot = item.slot === "malam" ? "malam" : "pagi";
      return {
        id: `${planMonth}-d${dayNumber}-${slot}-ai-${index}`,
        household_id: householdId,
        plan_month: planMonth,
        day_number: dayNumber,
        slot,
        recipe_id: `ai-${dayNumber}-${slot}`,
        dish_title: String(item.dish_title || "Menu Rumahan"),
        protein_type: ["telur", "tahu", "tempe", "ikan", "kombinasi"].includes(
          item.protein_type
        )
          ? item.protein_type
          : "kombinasi",
        veggie_style: item.veggie_style === "kuah" ? "kuah" : "tumis",
        shared_base_note: item.shared_base_note ? String(item.shared_base_note) : null,
        ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
        steps: Array.isArray(item.steps) ? item.steps : [],
        estimated_cost: Number(item.estimated_cost) || 15000,
        is_cooked: false,
      };
    });
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const householdId = String(body?.householdId ?? "demo-household-1");
  const planMonth = String(body?.planMonth ?? "2026-12");
  const seedOffset = Number(body?.seedOffset ?? 0);
  const preferenceNote = String(body?.preferenceNote ?? "");
  const preferGemini = Boolean(body?.useGemini);
  const includeGorengan =
    body?.includeGorengan !== undefined
      ? Boolean(body.includeGorengan)
      : preferenceNote.toLowerCase().includes("gorengan");

  if (preferGemini && process.env.GEMINI_API_KEY) {
    const aiMeals = await tryGenerateWithGemini(
      householdId,
      planMonth,
      preferenceNote,
      includeGorengan
    );
    if (aiMeals) {
      return NextResponse.json({
        source: "gemini",
        meals: aiMeals,
      });
    }
  }

  const meals = generate30DayMealPlan(householdId, planMonth, seedOffset, {
    includeGorengan,
  });
  return NextResponse.json({
    source: "smart_curated",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    meals,
  });
}
