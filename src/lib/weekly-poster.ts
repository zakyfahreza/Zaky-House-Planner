import {
  formatMonthLabel,
  formatRupiah,
  formatSharedBaseNote,
} from "@/lib/format";
import { aggregateGroceriesForCycle } from "@/lib/grocery";
import type { MealPlanItem } from "@/types/planner";

export interface WeeklyPosterOptions {
  monthKey: string;
  startDay: number;
  meals: MealPlanItem[];
  includeRecipeSteps: boolean;
  includePrices: boolean;
}

const SAGE_COLORS = {
  bg: "#F7F6F1",
  card: "#FFFFFF",
  soft: "#E7EFE9",
  softStrong: "#CDE0D3",
  morningBg: "#FBF7ED",
  eveningBg: "#F2F7F3",
  border: "#DFE4DA",
  primary: "#3D6B52",
  secondary: "#284B38",
  dark: "#1F3A2B",
  ink: "#1E2822",
  muted: "#5D6A62",
};

const imageCache = new Map<string, HTMLImageElement | null>();

function loadCachedImage(src: string): Promise<HTMLImageElement | null> {
  if (imageCache.has(src)) {
    return Promise.resolve(imageCache.get(src) ?? null);
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      imageCache.set(src, null);
      resolve(null);
    };
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > 0) {
    const joined = lines.join(" ");
    if (joined.length < text.trim().length - 2) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -3)}...`;
    }
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Menggambar ilustrasi piring & mangkuk hidangan bergaya watercolor editorial
 * sesuai jenis lauk, model sayur (tumis/kuah), dan lauk gorengan pendamping.
 */
function drawMealIllustration(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  meal: MealPlanItem
) {
  const titleLower = meal.dish_title.toLowerCase();
  const isKuah = meal.veggie_style === "kuah";
  const hasGorengan =
    titleLower.includes("bakwan") ||
    titleLower.includes("mendoan") ||
    titleLower.includes("tahu isi") ||
    titleLower.includes("perkedel") ||
    titleLower.includes("martabak") ||
    titleLower.includes("tepung krispi");

  ctx.save();

  // Frame kartu ilustrasi lembut
  drawRoundedRect(ctx, x, y, size, size, 20);
  const bgGrad = ctx.createRadialGradient(
    x + size * 0.45,
    y + size * 0.4,
    8,
    x + size * 0.5,
    y + size * 0.5,
    size * 0.72
  );
  bgGrad.addColorStop(0, "#FFFFFF");
  bgGrad.addColorStop(0.65, isKuah ? "#EAF3ED" : "#FBF4E4");
  bgGrad.addColorStop(1, "#E2ECE5");
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#D4DFD6";
  ctx.stroke();

  // Piring utama
  const plateCx = isKuah ? x + size * 0.42 : x + size * 0.5;
  const plateCy = isKuah ? y + size * 0.58 : y + size * 0.53;
  const plateR = isKuah ? size * 0.31 : size * 0.37;

  ctx.save();
  ctx.shadowColor = "rgba(31, 58, 43, 0.14)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.arc(plateCx, plateCy, plateR, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(plateCx, plateCy, plateR * 0.82, 0, Math.PI * 2);
  ctx.fillStyle = "#FAF8F2";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#E5E7DF";
  ctx.stroke();

  // Gambar Sayur Tumis di bagian atas/kanan piring bila bukan kuah
  if (!isKuah) {
    const greens = ["#4E8762", "#3A6E4D", "#6DA37D"];
    for (let i = 0; i < 6; i++) {
      const ang = -0.9 + i * 0.36;
      const gx = plateCx + Math.cos(ang) * plateR * 0.42;
      const gy = plateCy + Math.sin(ang) * plateR * 0.36 - 4;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(ang);
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (titleLower.includes("wortel") || titleLower.includes("cabai")) {
      ctx.fillStyle = "#D96B38";
      ctx.beginPath();
      ctx.arc(plateCx + 10, plateCy - 12, 2.5, 0, Math.PI * 2);
      ctx.arc(plateCx + 16, plateCy - 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Gambar Lauk Utama di atas piring
  const p = meal.protein_type;
  if (p === "ikan" || titleLower.includes("ikan") || titleLower.includes("lele") || titleLower.includes("nila") || titleLower.includes("tongkol") || titleLower.includes("pindang")) {
    // Ikan goreng/bumbu utuh keemasan
    ctx.save();
    ctx.translate(plateCx - 2, plateCy + 4);
    ctx.rotate(-0.28);
    ctx.fillStyle = "#C77D38";
    ctx.beginPath();
    ctx.ellipse(0, 0, plateR * 0.56, plateR * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ekor ikan
    ctx.beginPath();
    ctx.moveTo(plateR * 0.48, 0);
    ctx.lineTo(plateR * 0.74, -plateR * 0.2);
    ctx.lineTo(plateR * 0.74, plateR * 0.2);
    ctx.closePath();
    ctx.fillStyle = "#B46B2A";
    ctx.fill();
    // Garis sayatan krispi + mata
    ctx.strokeStyle = "#F3D39C";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(-2, 5);
    ctx.moveTo(2, -5);
    ctx.lineTo(6, 5);
    ctx.stroke();
    ctx.fillStyle = "#1E2822";
    ctx.beginPath();
    ctx.arc(-plateR * 0.34, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Sambal tomat & jeruk nipis mini
    ctx.fillStyle = "#D4493A";
    ctx.beginPath();
    ctx.arc(plateCx - plateR * 0.42, plateCy + plateR * 0.42, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#70A955";
    ctx.beginPath();
    ctx.arc(plateCx + plateR * 0.35, plateCy + plateR * 0.42, 4, 0, Math.PI);
    ctx.fill();
  } else if (p === "telur" || (p === "kombinasi" && titleLower.includes("telur"))) {
    if (titleLower.includes("dadar") || titleLower.includes("fuyunghai")) {
      // Telur dadar gulung/lipat hangat dengan daun bawang
      ctx.fillStyle = "#E7AA3B";
      ctx.beginPath();
      ctx.ellipse(plateCx - 4, plateCy + 4, plateR * 0.48, plateR * 0.34, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3E7A4E";
      ctx.fillRect(plateCx - 10, plateCy, 3, 2);
      ctx.fillRect(plateCx + 2, plateCy + 5, 3, 2);
    } else if (titleLower.includes("ceplok")) {
      // Telur mata sapi / ceplok + saus kecap
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#E5DFC8";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(plateCx - 4, plateCy + 4, plateR * 0.44, plateR * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F0A824";
      ctx.beginPath();
      ctx.arc(plateCx - 4, plateCy + 3, plateR * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Telur rebus / balado / semur belah dua
      for (const dx of [-8, 7]) {
        ctx.fillStyle = titleLower.includes("balado") ? "#D64937" : "#8A5230";
        ctx.beginPath();
        ctx.ellipse(plateCx + dx, plateCy + 5, 8.5, 11, dx < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.ellipse(plateCx + dx, plateCy + 5, 6.2, 8.5, dx < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#F0B130";
        ctx.beginPath();
        ctx.arc(plateCx + dx, plateCy + 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (p === "tempe" || titleLower.includes("tempe")) {
    // Potongan tempe keemasan / orek kecap
    const slices = [
      { dx: -10, dy: 5, rot: -0.25 },
      { dx: 2, dy: 0, rot: 0.1 },
      { dx: -2, dy: 10, rot: 0.22 },
    ];
    for (const sl of slices) {
      ctx.save();
      ctx.translate(plateCx + sl.dx, plateCy + sl.dy);
      ctx.rotate(sl.rot);
      drawRoundedRect(ctx, -9, -6, 18, 12, 3);
      ctx.fillStyle = titleLower.includes("bacem") || titleLower.includes("orek") ? "#9C5B31" : "#DFAD5B";
      ctx.fill();
      ctx.strokeStyle = "#B87E36";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Tahu kuning/putih goreng lembut
    const cubes = [
      { dx: -10, dy: 4 },
      { dx: 4, dy: -2 },
      { dx: 0, dy: 11 },
    ];
    for (const c of cubes) {
      drawRoundedRect(ctx, plateCx + c.dx - 7, plateCy + c.dy - 6, 14, 12, 3);
      ctx.fillStyle = titleLower.includes("kuning") ? "#EFC04D" : "#F5E2B3";
      ctx.fill();
      ctx.strokeStyle = "#C99F4B";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  // Mangkuk Sayur Berkuah di kanan atas bila model "kuah"
  if (isKuah) {
    const bowlCx = x + size * 0.72;
    const bowlCy = y + size * 0.34;
    const bowlR = size * 0.22;

    ctx.save();
    ctx.shadowColor = "rgba(31, 58, 43, 0.15)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.arc(bowlCx, bowlCy, bowlR, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(bowlCx, bowlCy, bowlR * 0.82, 0, Math.PI * 2);
    ctx.fillStyle =
      titleLower.includes("lodeh") || titleLower.includes("santan") || titleLower.includes("kuning")
        ? "#F6D988"
        : titleLower.includes("semur")
        ? "#A8744A"
        : "#DFECDF";
    ctx.fill();

    // Potongan sayur di mangkuk kuah
    ctx.fillStyle = "#458359";
    ctx.beginPath();
    ctx.arc(bowlCx - 4, bowlCy - 2, 3.2, 0, Math.PI * 2);
    ctx.arc(bowlCx + 5, bowlCy + 3, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#E88438";
    ctx.beginPath();
    ctx.arc(bowlCx + 4, bowlCy - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Uap hangat halus
    ctx.strokeStyle = "rgba(93, 106, 98, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bowlCx - 4, bowlCy - bowlR - 2);
    ctx.quadraticCurveTo(bowlCx - 7, bowlCy - bowlR - 7, bowlCx - 3, bowlCy - bowlR - 11);
    ctx.moveTo(bowlCx + 4, bowlCy - bowlR - 1);
    ctx.quadraticCurveTo(bowlCx + 1, bowlCy - bowlR - 6, bowlCx + 5, bowlCy - bowlR - 10);
    ctx.stroke();
  }

  // Pelengkap gorengan krispi di tepi piring
  if (hasGorengan) {
    const gx = x + size * 0.78;
    const gy = y + size * 0.76;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(gx, gy, 11, 8, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#DC9A3C";
    ctx.fill();
    ctx.strokeStyle = "#B47524";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#4C875B";
    ctx.fillRect(gx - 4, gy - 2, 3, 2);
    ctx.fillStyle = "#E36B2C";
    ctx.fillRect(gx + 2, gy + 1, 2.5, 2);
    ctx.restore();
  }

  ctx.restore();
}

export async function generateWeeklyMealPosterDataUrl(
  opts: WeeklyPosterOptions
): Promise<string> {
  const colors = SAGE_COLORS;
  const startDay = Math.max(1, Math.min(26, Math.round(opts.startDay)));
  const endDay = Math.min(30, startDay + 4);
  const dayNumbers = Array.from(
    { length: endDay - startDay + 1 },
    (_, i) => startDay + i
  );

  const periodMeals = opts.meals.filter(
    (m) => m.day_number >= startDay && m.day_number <= endDay
  );
  const periodTotalCost = periodMeals.reduce(
    (acc, m) => acc + Number(m.estimated_cost),
    0
  );
  const avgDailyCost = Math.round(
    periodTotalCost / Math.max(1, dayNumbers.length)
  );

  const aggregatedGroceries = aggregateGroceriesForCycle(
    opts.meals,
    { type: "5day", startDay },
    {}
  );

  const W = 1600;
  const PAD = 56;
  const GAP = 28;
  const COL_W = (W - PAD * 2 - GAP) / 2;
  const INNER_W = COL_W - 48;

  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d")!;

  interface DayRenderBlock {
    day: number;
    pagi?: MealPlanItem;
    malam?: MealPlanItem;
    dayCost: number;
    tipLines: string[];
    pagiTitleLines: string[];
    pagiIngLines: string[];
    pagiStepLines: string[];
    malamTitleLines: string[];
    malamIngLines: string[];
    malamStepLines: string[];
    height: number;
  }

  const dayBlocks: DayRenderBlock[] = dayNumbers.map((day) => {
    const pagi = periodMeals.find(
      (m) => m.day_number === day && m.slot === "pagi"
    );
    const malam = periodMeals.find(
      (m) => m.day_number === day && m.slot === "malam"
    );
    const dayCost = (pagi?.estimated_cost ?? 0) + (malam?.estimated_cost ?? 0);

    mCtx.font = "500 17px sans-serif";
    const tipLines = pagi?.shared_base_note
      ? wrapLines(
          mCtx,
          `Belanja pagi: ${formatSharedBaseNote(pagi.shared_base_note)}`,
          INNER_W - 28,
          2
        )
      : [];

    const measureMeal = (meal?: MealPlanItem) => {
      if (!meal) return { title: [], ing: [], step: [] };
      const boxInnerW = INNER_W - 36;
      mCtx.font = "700 21px Georgia, serif";
      const title = wrapLines(mCtx, meal.dish_title, boxInnerW - 116, 3);

      mCtx.font = "500 16px sans-serif";
      const ingText = meal.ingredients
        .map((i) => `${i.name} (${i.qty} ${i.unit})`)
        .join("  •  ");
      const ing = wrapLines(mCtx, ingText, boxInnerW - 8, 4);

      let step: string[] = [];
      if (opts.includeRecipeSteps && meal.steps.length > 0) {
        mCtx.font = "500 15.5px sans-serif";
        const stepText = meal.steps
          .map((s, idx) => `${idx + 1}. ${s}`)
          .join("  ");
        step = wrapLines(mCtx, stepText, boxInnerW - 24, 5);
      }
      return { title, ing, step };
    };

    const pM = measureMeal(pagi);
    const mM = measureMeal(malam);

    const calcBoxH = (m: {
      title: string[];
      ing: string[];
      step: string[];
    }) => {
      const heroH = Math.max(102, m.title.length * 28 + 10);
      const bahanH = 28 + m.ing.length * 23 + 10;
      const resepH =
        m.step.length > 0 ? 14 + 28 + m.step.length * 22 + 12 : 0;
      return 16 + 34 + heroH + 10 + bahanH + resepH + 14;
    };

    let h = 24 + 44;
    if (tipLines.length > 0) h += 18 + tipLines.length * 23 + 14;
    if (pagi) {
      h += calcBoxH(pM) + 12;
    }
    if (malam) {
      h += calcBoxH(mM) + 12;
    }
    h += 18;

    return {
      day,
      pagi,
      malam,
      dayCost,
      tipLines,
      pagiTitleLines: pM.title,
      pagiIngLines: pM.ing,
      pagiStepLines: pM.step,
      malamTitleLines: mM.title,
      malamIngLines: mM.ing,
      malamStepLines: mM.step,
      height: h,
    };
  });

  const topGroceries = aggregatedGroceries.slice(0, 14);
  const summaryCardHeight = 160 + Math.ceil(topGroceries.length / 2) * 40 + 72;

  const totalSlots = dayBlocks.length + 1;
  const rowsCount = Math.ceil(totalSlots / 2);
  const rowHeights: number[] = [];
  for (let r = 0; r < rowsCount; r++) {
    const leftH = dayBlocks[r * 2]?.height ?? summaryCardHeight;
    const rightH =
      r * 2 + 1 < dayBlocks.length
        ? dayBlocks[r * 2 + 1].height
        : r * 2 + 1 === dayBlocks.length
        ? summaryCardHeight
        : 0;
    rowHeights.push(Math.max(leftH, rightH));
  }

  const HEADER_H = 246;
  const FOOTER_H = 74;
  const H =
    PAD +
    HEADER_H +
    GAP +
    rowHeights.reduce((a, b) => a + b, 0) +
    GAP * Math.max(0, rowsCount - 1) +
    FOOTER_H +
    PAD;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const [washImg, blossomImg, oliveImg, lineImg] = await Promise.all([
    loadCachedImage("/assets/watercolor-wash.jpg"),
    loadCachedImage("/assets/botanical-blossom.png"),
    loadCachedImage("/assets/botanical-olive.png"),
    loadCachedImage("/assets/botanical-line.png"),
  ]);

  // Base cream + soft watercolor background + dot grid
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, H);

  if (washImg) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.drawImage(washImg, 0, 0, W, H);
    ctx.restore();
  }

  ctx.fillStyle = "rgba(93, 106, 98, 0.16)";
  for (let x = 24; x < W; x += 32) {
    for (let y = 24; y < H; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Header Banner Card with soft shadow & watercolor texture
  ctx.save();
  ctx.shadowColor = "rgba(31, 58, 43, 0.10)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, PAD, PAD, W - PAD * 2, HEADER_H, 34);
  const heroGrad = ctx.createLinearGradient(PAD, PAD, W - PAD, PAD + HEADER_H);
  heroGrad.addColorStop(0, "#F6F2E9");
  heroGrad.addColorStop(0.5, "#FFFFFF");
  heroGrad.addColorStop(1, "#E5EFE8");
  ctx.fillStyle = heroGrad;
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, PAD, PAD, W - PAD * 2, HEADER_H, 34);
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.softStrong;
  ctx.stroke();

  if (washImg) {
    ctx.save();
    drawRoundedRect(ctx, PAD, PAD, W - PAD * 2, HEADER_H, 34);
    ctx.clip();
    ctx.globalAlpha = 0.22;
    ctx.drawImage(washImg, PAD, PAD, W - PAD * 2, HEADER_H);
    ctx.restore();
  }

  if (lineImg) {
    ctx.save();
    drawRoundedRect(ctx, PAD, PAD, W - PAD * 2, HEADER_H, 34);
    ctx.clip();
    ctx.globalAlpha = 0.22;
    const lh = 220;
    const lw = (lineImg.width / lineImg.height) * lh;
    ctx.drawImage(lineImg, PAD - 12, PAD - 24, lw, lh);
    ctx.restore();
  }

  if (blossomImg) {
    ctx.save();
    drawRoundedRect(ctx, PAD, PAD, W - PAD * 2, HEADER_H, 34);
    ctx.clip();
    ctx.globalAlpha = 0.94;
    const imgH = 278;
    const imgW = (blossomImg.width / blossomImg.height) * imgH;
    ctx.drawImage(blossomImg, W - PAD - imgW + 12, PAD - 16, imgW, imgH);
    ctx.restore();
  }

  // Header Texts
  ctx.fillStyle = colors.soft;
  drawRoundedRect(ctx, PAD + 44, PAD + 34, 310, 36, 18);
  ctx.fill();
  ctx.fillStyle = colors.primary;
  ctx.font = "700 15px sans-serif";
  ctx.fillText(
    `Meal Plan 5 Hari • Hari ${startDay}–${endDay}`,
    PAD + 64,
    PAD + 58
  );

  ctx.fillStyle = colors.ink;
  ctx.font = "700 46px Georgia, serif";
  ctx.fillText(
    `Menu Masak ${formatMonthLabel(opts.monthKey)}`,
    PAD + 44,
    PAD + 118
  );

  ctx.fillStyle = colors.secondary;
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillText(
    `Hari ${startDay}–${endDay} • 2x masak sehari (belanja pagi di tukang sayur)`,
    PAD + 44,
    PAD + 156
  );

  if (opts.includePrices) {
    ctx.fillStyle = colors.primary;
    drawRoundedRect(ctx, PAD + 44, PAD + 178, 520, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 17px sans-serif";
    ctx.fillText(
      `Estimasi Belanja 5 Hari: ${formatRupiah(
        periodTotalCost
      )} (~${formatRupiah(avgDailyCost)}/hari)`,
      PAD + 66,
      PAD + 205
    );
  }

  let curY = PAD + HEADER_H + GAP;

  const drawMealBox = (
    x: number,
    y: number,
    w: number,
    slotLabel: string,
    bgTint: string,
    meal: MealPlanItem,
    titleLines: string[],
    ingLines: string[],
    stepLines: string[]
  ): number => {
    const heroH = Math.max(102, titleLines.length * 28 + 10);
    const bahanH = 28 + ingLines.length * 23 + 10;
    const resepH =
      stepLines.length > 0 ? 14 + 28 + stepLines.length * 22 + 12 : 0;
    const boxH = 16 + 34 + heroH + 10 + bahanH + resepH + 14;

    drawRoundedRect(ctx, x, y, w, boxH, 20);
    ctx.fillStyle = bgTint;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = colors.border;
    ctx.stroke();

    let innerY = y + 16;
    const padX = x + 18;
    const innerW = w - 36;

    // Baris atas: label slot + estimasi harga
    ctx.fillStyle = colors.secondary;
    ctx.font = "700 14px sans-serif";
    ctx.fillText(
      `${slotLabel} • ${meal.protein_type.charAt(0).toUpperCase() + meal.protein_type.slice(1)} • ${
        meal.veggie_style === "tumis" ? "Tumis" : "Kuah"
      }`,
      padX,
      innerY + 14
    );

    if (opts.includePrices) {
      const priceStr = formatRupiah(meal.estimated_cost);
      ctx.font = "700 15px sans-serif";
      const pw = ctx.measureText(priceStr).width;
      ctx.fillStyle = "#FFFFFF";
      drawRoundedRect(ctx, padX + innerW - pw - 22, innerY - 4, pw + 22, 26, 13);
      ctx.fill();
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = colors.primary;
      ctx.fillText(priceStr, padX + innerW - pw - 11, innerY + 14);
    }

    innerY += 34;

    // Hero baris menu: judul masakan di kiri + ilustrasi piring menu di kanan
    const illusSize = 100;
    drawMealIllustration(
      ctx,
      padX + innerW - illusSize,
      innerY,
      illusSize,
      meal
    );

    let titleY = innerY + 18;
    ctx.fillStyle = colors.ink;
    ctx.font = "700 21px Georgia, serif";
    for (const line of titleLines) {
      ctx.fillText(line, padX, titleY);
      titleY += 28;
    }

    innerY += heroH + 10;

    // Bagian 1: Bahan Masak (Lencana jelas + warna teks kontras)
    ctx.fillStyle = colors.soft;
    drawRoundedRect(ctx, padX, innerY, 114, 22, 11);
    ctx.fill();
    ctx.fillStyle = colors.secondary;
    ctx.font = "700 12px sans-serif";
    ctx.fillText("Bahan Masak", padX + 14, innerY + 15);
    innerY += 28;

    ctx.fillStyle = colors.ink;
    ctx.font = "500 16px sans-serif";
    for (const line of ingLines) {
      ctx.fillText(line, padX + 4, innerY + 14);
      innerY += 23;
    }
    innerY += 10;

    // Bagian 2: CARA MASAK / RESEP (Pemisah tegas + kotak kontras agar mudah dibaca)
    if (stepLines.length > 0) {
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, innerY);
      ctx.lineTo(padX + innerW, innerY);
      ctx.stroke();

      innerY += 12;
      const stripH = 28 + stepLines.length * 22 + 12;
      drawRoundedRect(ctx, padX, innerY, innerW, stripH, 14);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fill();
      ctx.strokeStyle = colors.softStrong;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = colors.primary;
      drawRoundedRect(ctx, padX + 12, innerY + 10, 112, 22, 11);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 12px sans-serif";
      ctx.fillText("Cara Masak", padX + 24, innerY + 25);

      let sy = innerY + 42;
      ctx.fillStyle = colors.secondary;
      ctx.font = "500 15.5px sans-serif";
      for (const line of stepLines) {
        ctx.fillText(line, padX + 12, sy + 12);
        sy += 22;
      }
    }

    return y + boxH + 12;
  };

  for (let r = 0; r < rowsCount; r++) {
    const rowH = rowHeights[r];
    for (let c = 0; c < 2; c++) {
      const idx = r * 2 + c;
      const x = PAD + c * (COL_W + GAP);

      if (idx < dayBlocks.length) {
        const block = dayBlocks[idx];

        ctx.save();
        ctx.shadowColor = "rgba(31, 58, 43, 0.08)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        drawRoundedRect(ctx, x, curY, COL_W, rowH, 28);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.fill();
        ctx.restore();

        drawRoundedRect(ctx, x, curY, COL_W, rowH, 28);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = colors.border;
        ctx.stroke();

        // Subtle botanical watermark inside card corner
        if (oliveImg) {
          ctx.save();
          drawRoundedRect(ctx, x, curY, COL_W, rowH, 28);
          ctx.clip();
          ctx.globalAlpha = 0.09;
          const oh = 180;
          const ow = (oliveImg.width / oliveImg.height) * oh;
          ctx.drawImage(oliveImg, x + COL_W - ow + 18, curY - 14, ow, oh);
          ctx.restore();
        }

        // Day Header
        ctx.fillStyle = colors.primary;
        drawRoundedRect(ctx, x + 24, curY + 22, 134, 34, 17);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 16px sans-serif";
        ctx.fillText(`Hari ke-${block.day}`, x + 44, curY + 44);

        if (opts.includePrices) {
          const dayStr = `Total ~${formatRupiah(block.dayCost)}`;
          ctx.font = "700 17px sans-serif";
          const dw = ctx.measureText(dayStr).width;
          ctx.fillStyle = colors.ink;
          ctx.fillText(dayStr, x + COL_W - 24 - dw, curY + 44);
        }

        let yCursor = curY + 72;

        if (block.tipLines.length > 0) {
          const tipH = block.tipLines.length * 23 + 18;
          ctx.fillStyle = colors.soft;
          drawRoundedRect(ctx, x + 24, yCursor, INNER_W, tipH, 14);
          ctx.fill();
          ctx.fillStyle = colors.secondary;
          ctx.font = "600 15px sans-serif";
          let ty = yCursor + 22;
          for (const tl of block.tipLines) {
            ctx.fillText(tl, x + 36, ty);
            ty += 23;
          }
          yCursor += tipH + 14;
        }

        if (block.pagi) {
          yCursor = drawMealBox(
            x + 24,
            yCursor,
            INNER_W,
            "Masak pagi",
            colors.morningBg,
            block.pagi,
            block.pagiTitleLines,
            block.pagiIngLines,
            block.pagiStepLines
          );
        }

        if (block.malam) {
          drawMealBox(
            x + 24,
            yCursor,
            INNER_W,
            "Masak malam",
            colors.eveningBg,
            block.malam,
            block.malamTitleLines,
            block.malamIngLines,
            block.malamStepLines
          );
        }
      } else if (idx === dayBlocks.length) {
        // 8th slot: Dark Forest Sage Rekap Belanja Mingguan
        ctx.save();
        ctx.shadowColor = "rgba(31, 58, 43, 0.14)";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        drawRoundedRect(ctx, x, curY, COL_W, rowH, 28);
        ctx.fillStyle = colors.dark;
        ctx.fill();
        ctx.restore();

        if (lineImg) {
          ctx.save();
          drawRoundedRect(ctx, x, curY, COL_W, rowH, 28);
          ctx.clip();
          ctx.globalAlpha = 0.12;
          const lh = 260;
          const lw = (lineImg.width / lineImg.height) * lh;
          ctx.drawImage(lineImg, x + COL_W - lw + 10, curY - 10, lw, lh);
          ctx.restore();
        }

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 30px Georgia, serif";
        ctx.fillText(
          `Rekap Belanja 5 Hari (${startDay}–${endDay})`,
          x + 28,
          curY + 56
        );

        ctx.fillStyle = "#BED0C5";
        ctx.font = "500 17px sans-serif";
        ctx.fillText(
          `Total ${aggregatedGroceries.length} bahan utama di tukang sayur`,
          x + 28,
          curY + 88
        );

        const halfW = (INNER_W - 18) / 2;
        let gy = curY + 120;
        for (let i = 0; i < topGroceries.length; i += 2) {
          for (let col = 0; col < 2; col++) {
            const gItem = topGroceries[i + col];
            if (!gItem) continue;
            const gx = x + 24 + col * (halfW + 18);
            ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
            drawRoundedRect(ctx, gx, gy, halfW, 32, 12);
            ctx.fill();
            ctx.fillStyle = "#F8F7F3";
            ctx.font = "600 14px sans-serif";
            const label = `${gItem.name} (${gItem.total_qty} ${gItem.unit})`;
            const clipped =
              label.length > 28 ? `${label.slice(0, 26)}..` : label;
            ctx.fillText(clipped, gx + 12, gy + 21);
          }
          gy += 40;
        }

        if (opts.includePrices) {
          ctx.fillStyle = "#E7EFE9";
          drawRoundedRect(ctx, x + 24, curY + rowH - 68, INNER_W, 44, 18);
          ctx.fill();
          ctx.fillStyle = colors.dark;
          ctx.font = "700 18px sans-serif";
          ctx.fillText(
            `Perkiraan Total Belanja 5 Hari: ${formatRupiah(periodTotalCost)}`,
            x + 42,
            curY + rowH - 40
          );
        }
      }
    }
    curY += rowH + GAP;
  }

  ctx.fillStyle = colors.muted;
  ctx.font = "600 17px sans-serif";
  ctx.fillText(
    "Planner Rumah Tangga • Rencana Masak 5 Hari, Resep Praktis & Rekap Belanja Tukang Sayur",
    PAD,
    H - 40
  );

  return canvas.toDataURL("image/png");
}
