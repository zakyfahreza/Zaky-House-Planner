"use client";

import Image from "next/image";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  BellRing,
  Bot,
  CalendarDays,
  Check,
  CheckCheck,
  Flame,
  Loader2,
  Mic,
  Send,
  Sparkles,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from "lucide-react";
import { formatCompactRupiah, formatMonthLabel } from "@/lib/format";
import type { MonthlyBudgetSummary } from "@/lib/budget";
import type {
  AiChatMessage,
  AiProposedAction,
  PlannerSnapshot,
} from "@/types/planner";

interface SpeechRecognitionResultItem {
  readonly isFinal: boolean;
  0: { readonly transcript: string };
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<SpeechRecognitionResultItem>;
}

interface SpeechRecognitionErrorLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface AiAssistantTabProps {
  snapshot: PlannerSnapshot;
  summary: MonthlyBudgetSummary;
  monthKey: string;
  onApproveAction: (action: AiProposedAction) => Promise<void>;
}

const SUGGESTED_PROMPTS = [
  {
    label: "Evaluasi keuangan",
    prompt: "Evaluasi keuangan & anggaran bulan ini",
  },
  {
    label: "Menu hemat 30 hari",
    prompt: "Rekomendasi menu 30 hari yang lebih hemat & banyak kuah",
  },
  {
    label: "Tambah lauk gorengan AI",
    prompt: "Rekomendasikan lauk gorengan yang cocok untuk menu hari ini",
  },
  {
    label: "Tambah Dana Darurat",
    prompt: "Tambahkan anggaran baru Dana Darurat Rp 300rb",
  },
  {
    label: "Ingatkan listrik tgl 15",
    prompt: "Ingatkan bayar listrik tanggal 15",
  },
  {
    label: "Catat bensin 35rb",
    prompt: "Catat beli bensin Rp 35rb hari ini",
  },
];

function getActionIcon(kind: AiProposedAction["kind"]) {
  switch (kind) {
    case "update_category_budget":
    case "add_category":
    case "add_transaction":
      return <Wallet className="h-4 w-4" />;
    case "add_reminder":
      return <BellRing className="h-4 w-4" />;
    case "swap_meal":
      return <UtensilsCrossed className="h-4 w-4" />;
    case "add_gorengan_side":
      return <Flame className="h-4 w-4" />;
    case "regenerate_meals":
      return <CalendarDays className="h-4 w-4" />;
  }
}

function formatRecordingTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface ChatMessageListProps {
  messages: AiChatMessage[];
  busyActionId: string | null;
  speakingMsgId: string | null;
  loadingTtsMsgId: string | null;
  onToggleSpeak: (msgId: string, text: string) => void;
  onApprove: (msgId: string, action: AiProposedAction) => void;
  onReject: (msgId: string, actionId: string) => void;
  onApproveAll: (msg: AiChatMessage) => void;
}

const ChatMessageList = memo(function ChatMessageList({
  messages,
  busyActionId,
  speakingMsgId,
  loadingTtsMsgId,
  onToggleSpeak,
  onApprove,
  onReject,
  onApproveAll,
}: ChatMessageListProps) {
  return (
    <>
      {messages.map((msg) => {
        if (msg.role === "user") {
          return (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[84%] rounded-[20px] rounded-tr-sm bg-gradient-to-br from-[var(--theme-primary)] to-[var(--theme-dark)] px-4 py-2.5 text-[13px] leading-relaxed text-white shadow-xs sm:max-w-[75%] sm:text-sm">
                {msg.content}
              </div>
            </div>
          );
        }

        const pendingCount = (msg.actions ?? []).filter(
          (a) => msg.actionStatuses?.[a.id] === "pending"
        ).length;

        return (
          <div key={msg.id} className="flex items-start gap-2 sm:gap-2.5">
            <span className="mt-1 hidden h-7 w-7 shrink-0 aspect-square items-center justify-center rounded-full bg-[var(--theme-soft)] text-[var(--theme-primary)] shadow-2xs sm:flex">
              <Bot className="h-3.5 w-3.5" />
            </span>

            <div className="w-full max-w-2xl space-y-2.5 rounded-[20px] rounded-tl-sm border border-white/90 bg-white/92 p-3.5 shadow-2xs sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-border)]/60 pb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--theme-primary)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Asisten Rumah Zaky
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleSpeak(msg.id, msg.content)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                      speakingMsgId === msg.id || loadingTtsMsgId === msg.id
                        ? "border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white"
                        : "border-[var(--theme-border)] bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                    }`}
                    title="Bacakan dengan suara pria"
                  >
                    {loadingTtsMsgId === msg.id ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" /> Memuat...
                      </>
                    ) : speakingMsgId === msg.id ? (
                      <>
                        <VolumeX className="h-3 w-3" /> Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3" /> Dengar
                      </>
                    )}
                  </button>
                  {msg.source && (
                    <span className="rounded-full bg-[var(--theme-soft)]/75 px-2 py-0.5 text-[10px] font-semibold text-[var(--theme-soft-text)]">
                      {msg.source === "gemini" ? "Gemini AI" : "Smart Advisor"}
                    </span>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-line text-[13px] leading-relaxed text-[var(--theme-ink)] sm:text-sm">
                {msg.content}
              </p>

              {msg.actions && msg.actions.length > 0 && (
                <div className="space-y-2 border-t border-[var(--theme-border)]/70 pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-handwriting text-xs text-[var(--theme-primary)]">
                      Usulan perubahan ({msg.actions.length}) — butuh
                      persetujuan Anda:
                    </span>
                    {pendingCount > 1 && (
                      <button
                        type="button"
                        onClick={() => onApproveAll(msg)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-primary)] px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        <CheckCheck className="h-3 w-3" />
                        Setujui semua
                      </button>
                    )}
                  </div>

                  {msg.actions.map((act) => {
                    const status = msg.actionStatuses?.[act.id] ?? "pending";
                    const isBusy = busyActionId === act.id;

                    return (
                      <div
                        key={act.id}
                        className="flex flex-col gap-2.5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)]/75 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--theme-soft)] text-[var(--theme-primary)]">
                            {getActionIcon(act.kind)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-snug text-[var(--theme-ink)]">
                              {act.label}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-[var(--theme-muted)]">
                              {act.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {status === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onApprove(msg.id, act)}
                                className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-primary)] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
                              >
                                <Check className="h-3 w-3" />
                                {isBusy
                                  ? "Menerapkan..."
                                  : "Setujui & Terapkan"}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onReject(msg.id, act.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--theme-border)] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                              >
                                <X className="h-3 w-3" />
                                Tolak
                              </button>
                            </>
                          )}
                          {status === "approved" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-soft)] px-3 py-1 text-[11px] font-bold text-[var(--theme-soft-text)]">
                              <Check className="h-3 w-3" />
                              Diterapkan
                            </span>
                          )}
                          {status === "rejected" && (
                            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[var(--theme-muted)]">
                              Diabaikan
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
});

export function AiAssistantTab({
  snapshot,
  summary,
  monthKey,
  onApproveAction,
}: AiAssistantTabProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: "welcome-ai",
      role: "assistant",
      source: "smart_advisor",
      content: `Halo! Saya siap berdiskusi tentang rencana keuangan (${formatMonthLabel(
        monthKey
      )}), tagihan wajib, menu masakan 30 hari, daftar belanja sayur, dan agenda keluarga Anda.\n\nSaat ini pemasukan tercatat ${formatCompactRupiah(
        summary.totalIncome
      )} dengan saldo aman ${formatCompactRupiah(
        summary.safeToSpend
      )}. Setiap perubahan yang saya rekomendasikan hanya akan diterapkan setelah Anda menekan "Setujui & Terapkan".`,
      createdAt: "",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const [listening, setListening] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingTtsMsgId, setLoadingTtsMsgId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [viewportChatMaxH, setViewportChatMaxH] = useState<number | null>(null);

  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Record<string, string | undefined>>({});
  const ttsInFlightRef = useRef<
    Record<string, Promise<string | null> | undefined>
  >({});
  const ttsAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const isHoldingRef = useRef(false);
  const pressStartRef = useRef(0);
  const transcriptRef = useRef("");
  const dispatchedRef = useRef(false);
  const cancelledRef = useRef(false);
  const finalizeTimerRef = useRef<number | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const sendMessageRef = useRef<(text: string) => Promise<void>>(async () => {});
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    const syncViewportHeight = () => {
      if (!vv || typeof window === "undefined") return;
      const isCompactScreen = window.innerWidth < 768;
      const isKeyboardUp = vv.height < window.innerHeight * 0.82;
      if (isCompactScreen && isKeyboardUp) {
        setViewportChatMaxH(Math.max(210, Math.round(vv.height - 110)));
        window.setTimeout(() => {
          composerRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end",
          });
        }, 60);
      } else {
        setViewportChatMaxH(null);
      }
    };

    vv?.addEventListener("resize", syncViewportHeight);
    return () => {
      mountedRef.current = false;
      vv?.removeEventListener("resize", syncViewportHeight);
      if (finalizeTimerRef.current) window.clearTimeout(finalizeTimerRef.current);
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      recognitionRef.current?.abort?.();
      ttsAbortRef.current?.abort();
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current = null;
      }
      Object.values(ttsCacheRef.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
      ttsCacheRef.current = {};
      ttsInFlightRef.current = {};
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const fetchMaleTtsUrl = (msgId: string, text: string): Promise<string | null> => {
    const existing = ttsCacheRef.current[msgId];
    if (existing) return Promise.resolve(existing);

    const pending = ttsInFlightRef.current[msgId];
    if (pending) return pending;

    const task = (async () => {
      try {
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) return null;
        const blob = await res.blob();
        if (!mountedRef.current) return null;
        const audioUrl = URL.createObjectURL(blob);
        ttsCacheRef.current[msgId] = audioUrl;
        return audioUrl;
      } catch {
        return null;
      } finally {
        delete ttsInFlightRef.current[msgId];
      }
    })();

    ttsInFlightRef.current[msgId] = task;
    return task;
  };

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || !last.content) return;
    if (last.id === "welcome-ai") return;
    if (
      Boolean(ttsCacheRef.current[last.id]) ||
      Boolean(ttsInFlightRef.current[last.id])
    ) {
      return;
    }
    void fetchMaleTtsUrl(last.id, last.content);
  }, [messages]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, sending]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: "",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setSending(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          monthKey,
          householdName: snapshot.household.name,
          categories: snapshot.categories,
          transactions: snapshot.transactions,
          billPayments: snapshot.billPayments,
          mealPlans: snapshot.mealPlans,
          reminders: snapshot.reminders ?? [],
        }),
      });
      const json = await res.json();

      const actions: AiProposedAction[] = Array.isArray(json?.actions)
        ? json.actions
        : [];
      const statuses: Record<string, "pending" | "approved" | "rejected"> = {};
      for (const act of actions) {
        statuses[act.id] = "pending";
      }

      const botMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        source: json?.source === "gemini" ? "gemini" : "smart_advisor",
        content:
          typeof json?.reply === "string"
            ? json.reply
            : "Maaf, terjadi kendala saat memproses permintaan Anda.",
        actions,
        actionStatuses: statuses,
        createdAt: "",
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Gagal menghubungi server asisten. Silakan coba lagi.",
          createdAt: "",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  function stopRecIntervals() {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (finalizeTimerRef.current) {
      window.clearTimeout(finalizeTimerRef.current);
      finalizeTimerRef.current = null;
    }
  }

  function flushVoiceAndSend() {
    if (dispatchedRef.current) return;
    dispatchedRef.current = true;
    stopRecIntervals();
    setListening(false);
    setRecordingSeconds(0);

    const captured = transcriptRef.current.trim();
    const heldMs = Date.now() - pressStartRef.current;
    transcriptRef.current = "";
    setInterimText("");

    if (cancelledRef.current) {
      cancelledRef.current = false;
      return;
    }

    if (captured) {
      void sendMessageRef.current(captured);
    } else if (heldMs < 450) {
      setVoiceError(
        "Tahan tombol mikrofon sambil berbicara, lalu lepaskan untuk langsung mengirim pesan suara."
      );
    } else {
      setVoiceError("Suara belum terdengar jelas. Silakan tahan & bicara ulang.");
    }
  }

  function startHoldRecording(e: React.PointerEvent<HTMLButtonElement>) {
    e.preventDefault();
    if (sending || listening) return;

    setVoiceError(null);

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setVoiceError(
        "Fitur mikrofon membutuhkan HTTPS (saat deploy Vercel) atau localhost."
      );
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError(
        "Browser ini belum mendukung rekam suara. Gunakan Chrome atau Safari terbaru."
      );
      return;
    }

    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Abaikan jika browser tidak mengizinkan pointer capture
    }

    const recognition = new SpeechRec();
    recognition.lang = "id-ID";
    recognition.interimResults = true;
    recognition.continuous = true;

    isHoldingRef.current = true;
    pressStartRef.current = Date.now();
    transcriptRef.current = "";
    dispatchedRef.current = false;
    cancelledRef.current = false;

    recognition.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        const chunk = event.results[i]?.[0]?.transcript ?? "";
        if (chunk) combined += chunk + " ";
      }
      const cleaned = combined.trim();
      transcriptRef.current = cleaned;
      setInterimText(cleaned);
    };

    recognition.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        cancelledRef.current = true;
        isHoldingRef.current = false;
        stopRecIntervals();
        setListening(false);
        setRecordingSeconds(0);
        setInterimText("");
        setVoiceError(
          "Izin mikrofon ditolak. Mohon aktifkan izin mikrofon pada browser."
        );
      } else if (ev.error !== "aborted" && ev.error !== "no-speech") {
        cancelledRef.current = true;
        isHoldingRef.current = false;
        stopRecIntervals();
        setListening(false);
        setRecordingSeconds(0);
        setInterimText("");
        setVoiceError(`Gagal merekam suara (${ev.error}).`);
      }
    };

    recognition.onend = () => {
      if (!isHoldingRef.current && !dispatchedRef.current) {
        flushVoiceAndSend();
      }
    };

    recognitionRef.current = recognition;
    setListening(true);
    setRecordingSeconds(0);
    setInterimText("");

    recTimerRef.current = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);

    try {
      recognition.start();
    } catch {
      isHoldingRef.current = false;
      stopRecIntervals();
      setListening(false);
      setVoiceError("Mikrofon sedang sibuk. Silakan coba tahan kembali.");
    }
  }

  function releaseHoldRecording(cancel = false) {
    if (!isHoldingRef.current) return;
    isHoldingRef.current = false;
    cancelledRef.current = cancel;

    if (cancel) {
      recognitionRef.current?.abort?.();
      flushVoiceAndSend();
      return;
    }

    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }

    if (finalizeTimerRef.current) window.clearTimeout(finalizeTimerRef.current);
    finalizeTimerRef.current = window.setTimeout(() => {
      if (!dispatchedRef.current) {
        flushVoiceAndSend();
      }
    }, 550);
  }

  function stopAllSpeech() {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
      ttsAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setLoadingTtsMsgId(null);
    setSpeakingMsgId(null);
  }

  function speakWithBrowserMaleFallback(msgId: string, text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeakingMsgId(null);
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    const idVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith("id")
    );
    const maleVoice = idVoices.find((v) =>
      /andika|rizky|budi|ardi|male|pria|cowok|man|idd|idc/i.test(v.name)
    );
    if (!maleVoice) {
      setSpeakingMsgId(null);
      setVoiceError(
        "Suara pria server sedang sibuk sesaat, silakan ketuk Dengar lagi dalam beberapa detik."
      );
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.voice = maleVoice;
    utterance.pitch = 0.85;
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  }

  function playAudioUrl(msgId: string, url: string) {
    const audio = new Audio(url);
    ttsAudioRef.current = audio;
    audio.onended = () => {
      if (ttsAudioRef.current === audio) ttsAudioRef.current = null;
      setSpeakingMsgId(null);
    };
    audio.onerror = () => {
      if (ttsAudioRef.current === audio) ttsAudioRef.current = null;
      setSpeakingMsgId(null);
    };
    setSpeakingMsgId(msgId);
    void audio.play().catch(() => {
      setSpeakingMsgId(null);
    });
  }

  async function toggleSpeakReply(msgId: string, text: string) {
    if (speakingMsgId === msgId || loadingTtsMsgId === msgId) {
      stopAllSpeech();
      return;
    }

    stopAllSpeech();

    const cachedUrl = ttsCacheRef.current[msgId];
    if (cachedUrl) {
      playAudioUrl(msgId, cachedUrl);
      return;
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setLoadingTtsMsgId(msgId);

    try {
      const audioUrl = await fetchMaleTtsUrl(msgId, text);
      if (controller.signal.aborted) return;

      setLoadingTtsMsgId(null);
      if (audioUrl) {
        playAudioUrl(msgId, audioUrl);
      } else {
        speakWithBrowserMaleFallback(msgId, text);
      }
    } catch {
      if (controller.signal.aborted) return;
      setLoadingTtsMsgId(null);
      speakWithBrowserMaleFallback(msgId, text);
    }
  }

  async function handleApprove(msgId: string, action: AiProposedAction) {
    setBusyActionId(action.id);
    try {
      await onApproveAction(action);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                actionStatuses: {
                  ...(m.actionStatuses ?? {}),
                  [action.id]: "approved",
                },
              }
            : m
        )
      );
    } finally {
      setBusyActionId(null);
    }
  }

  function handleReject(msgId: string, actionId: string) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              actionStatuses: {
                ...(m.actionStatuses ?? {}),
                [actionId]: "rejected",
              },
            }
          : m
      )
    );
  }

  async function handleApproveAll(msg: AiChatMessage) {
    for (const act of msg.actions ?? []) {
      if (msg.actionStatuses?.[act.id] === "pending") {
        await handleApprove(msg.id, act);
      }
    }
  }

  const handleToggleSpeakStable = useCallback(
    (msgId: string, text: string) => {
      void toggleSpeakReply(msgId, text);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [speakingMsgId, loadingTtsMsgId]
  );

  const handleApproveStable = useCallback(
    (msgId: string, action: AiProposedAction) => {
      void handleApprove(msgId, action);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleRejectStable = useCallback((msgId: string, actionId: string) => {
    handleReject(msgId, actionId);
  }, []);

  const handleApproveAllStable = useCallback((msg: AiChatMessage) => {
    void handleApproveAll(msg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasText = input.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Header Diskusi AI + Rekomendasi Prompt Rapi Tanpa Terpotong */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-4 sm:p-5">
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={400}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-25 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-line.png"
          alt=""
          width={333}
          height={683}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-2 h-36 w-auto select-none opacity-20"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 aspect-square items-center justify-center rounded-full bg-[var(--theme-primary)] text-white shadow-xs">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
                Diskusi{" "}
                <span className="italic text-[var(--theme-primary)]">
                  Asisten AI
                </span>
              </h2>
              <p className="font-handwriting text-xs text-[var(--theme-muted)] sm:text-sm">
                Tanya strategi &amp; terapkan rekomendasi langsung jika setuju
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={sending}
            onClick={() =>
              sendMessage("Evaluasi keuangan & anggaran bulan ini")
            }
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/90 px-3.5 py-2 text-xs font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)] disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Audit Bulan Ini
          </button>
        </div>

        {/* Topik cepat — wrap rapi di mobile tanpa kepotong di pinggir */}
        <div className="relative z-10 mt-3.5 flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(item.prompt)}
              className="rounded-full border border-white/90 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-[var(--theme-ink)] shadow-2xs backdrop-blur-2xs transition hover:border-[var(--theme-primary)] hover:bg-[var(--theme-soft)] disabled:opacity-60"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Kolom Chat Watercolor Botanical — Responsif Saat Keyboard Mobile Naik */}
      <section
        className="card-elevated card-flush relative flex h-[56dvh] min-h-[230px] max-h-[640px] flex-col overflow-hidden rounded-[26px] border border-[var(--theme-soft-strong)]/85 bg-[#FBFBF7] sm:h-[62dvh] sm:min-h-[420px]"
        style={
          viewportChatMaxH
            ? { height: `${viewportChatMaxH}px`, maxHeight: `${viewportChatMaxH}px` }
            : undefined
        }
      >
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={600}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-22 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-olive.png"
          alt=""
          width={513}
          height={947}
          aria-hidden="true"
          className="pointer-events-none -bottom-10 -right-4 absolute h-52 w-auto select-none opacity-10"
        />

        {/* Daftar Pesan Scrollable */}
        <div className="relative z-10 flex-1 space-y-3.5 overflow-y-auto px-3.5 py-4 sm:px-5 sm:py-5">
          <ChatMessageList
            messages={messages}
            busyActionId={busyActionId}
            speakingMsgId={speakingMsgId}
            loadingTtsMsgId={loadingTtsMsgId}
            onToggleSpeak={handleToggleSpeakStable}
            onApprove={handleApproveStable}
            onReject={handleRejectStable}
            onApproveAll={handleApproveAllStable}
          />

          {sending && (
            <div className="flex items-start gap-2.5">
              <span className="hidden h-7 w-7 shrink-0 aspect-square items-center justify-center rounded-full bg-[var(--theme-soft)] text-[var(--theme-primary)] sm:flex">
                <Bot className="h-3.5 w-3.5" />
              </span>
              <div className="inline-flex items-center gap-2 rounded-[20px] rounded-tl-sm border border-white/90 bg-white/90 px-4 py-3 text-xs font-semibold text-[var(--theme-muted)] shadow-2xs">
                <span className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--theme-primary)] [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--theme-primary)] [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--theme-primary)]" />
                </span>
                <span>Sedang menganalisis data rumah tangga...</span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Bar Composer Bawah — ala WhatsApp (Input + 1 Tombol Bulat Mic/Send) */}
        <div
          ref={composerRef}
          className="relative z-10 border-t border-[var(--theme-border)]/80 bg-white/92 px-3.5 py-2.5 backdrop-blur-md sm:px-4 sm:py-3"
        >
          {voiceError && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="shrink-0 rounded-full p-0.5 text-amber-700 hover:bg-amber-100"
                aria-label="Tutup peringatan suara"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (hasText) {
                void sendMessage(input);
              }
            }}
            className="flex min-w-0 items-end gap-2 pr-0.5"
          >
            {listening ? (
              <div className="flex h-11 min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden rounded-full border border-[var(--theme-primary)]/45 bg-[var(--theme-soft)]/85 px-3.5 text-xs shadow-2xs">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-500" />
                  <span className="shrink-0 font-bold tabular-nums text-[var(--theme-dark)]">
                    {formatRecordingTimer(recordingSeconds)}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-[var(--theme-soft-text)]">
                    {interimText || "Lepas untuk kirim..."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => releaseHoldRecording(true)}
                  className="shrink-0 text-[11px] font-bold text-red-600"
                >
                  Batal
                </button>
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onFocus={() => {
                  setInputFocused(true);
                  window.setTimeout(() => {
                    composerRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "end",
                    });
                    chatBottomRef.current?.scrollIntoView({ block: "end" });
                  }, 120);
                  window.setTimeout(() => {
                    composerRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "end",
                    });
                  }, 320);
                }}
                onBlur={() => setInputFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (hasText) {
                      void sendMessage(input);
                    }
                  }
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setInput(val);
                  if (voiceError) setVoiceError(null);
                  const ta = textareaRef.current;
                  if (!ta) return;
                  if (val.length > 28 || val.includes("\n") || ta.scrollHeight > 48) {
                    window.requestAnimationFrame(() => {
                      if (!textareaRef.current) return;
                      textareaRef.current.style.height = "auto";
                      textareaRef.current.style.height = `${Math.min(
                        textareaRef.current.scrollHeight,
                        136
                      )}px`;
                    });
                  } else if (ta.style.height) {
                    ta.style.height = "";
                  }
                }}
                placeholder="Ketik pesan atau tahan mikrofon..."
                className="min-h-[44px] max-h-[136px] min-w-0 flex-1 resize-none overflow-y-auto break-words rounded-[22px] border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-4 py-2.5 text-sm leading-relaxed text-[var(--theme-ink)] outline-none transition placeholder:text-[var(--theme-muted)]/80 focus:border-[var(--theme-primary)] focus:bg-white"
              />
            )}

            {hasText && !listening ? (
              <button
                type="submit"
                disabled={sending}
                className="flex h-11 w-11 shrink-0 aspect-square items-center justify-center rounded-full bg-[var(--theme-primary)] text-white shadow-sm transition hover:bg-[var(--theme-primary-hover)] active:scale-95 disabled:opacity-50"
                aria-label="Kirim pesan"
                title="Kirim pesan"
              >
                <Send className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={sending}
                onPointerDown={startHoldRecording}
                onPointerUp={() => releaseHoldRecording(false)}
                onPointerCancel={() => releaseHoldRecording(true)}
                onContextMenu={(e) => e.preventDefault()}
                className={`flex h-11 w-11 shrink-0 aspect-square touch-none select-none items-center justify-center rounded-full shadow-sm transition ${
                  listening
                    ? "bg-red-500 text-white shadow-md ring-3 ring-red-500/25"
                    : "bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-hover)] active:scale-95"
                } disabled:opacity-50`}
                aria-label="Tahan untuk rekam suara, lepas untuk kirim"
                title="Tahan untuk bicara, lepas untuk langsung kirim"
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
          </form>

          {(!inputFocused || listening) && (
            <p className="mt-1.5 text-center text-[10px] text-[var(--theme-muted)]">
              {listening
                ? "Sedang merekam... lepaskan mikrofon untuk kirim"
                : "Tahan ikon mikrofon untuk pesan suara • atau ketik pesan"}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
