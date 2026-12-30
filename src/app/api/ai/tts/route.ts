import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export const maxDuration = 60;

const DEFAULT_SAMPLE_RATE = 24000;

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[*_`~#]/g, "")
    .replace(/Rp\s*/gi, "rupiah ")
    .replace(/\b(\d+)\s*rb\b/gi, "$1 ribu")
    .replace(/\b(\d+(?:[.,]\d+)?)\s*jt\b/gi, "$1 juta")
    .replace(/[•|]/g, ", ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 480);
}

function buildWavFromPcm16(pcmBytes: Buffer, sampleRate: number): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBytes]);
}

async function synthesizeEdgeMaleMp3(
  text: string
): Promise<{ buffer: Buffer | null; err?: string }> {
  let tts: MsEdgeTTS | null = null;
  try {
    tts = new MsEdgeTTS({ connectionTimeoutMs: 7000, synthesisTimeoutMs: 12000 });
    await tts.setMetadata(
      "id-ID-ArdiNeural",
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(text);
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const mp3Buffer = Buffer.concat(chunks);
    return mp3Buffer.length > 0
      ? { buffer: mp3Buffer }
      : { buffer: null, err: "empty_edge_stream" };
  } catch (e) {
    return {
      buffer: null,
      err: e instanceof Error ? e.message.slice(0, 120) : "edge_error",
    };
  } finally {
    try {
      tts?.close();
    } catch {
      // ignore close errors
    }
  }
}

async function synthesizeGeminiMaleWav(
  text: string
): Promise<{ buffer: Buffer | null; err?: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { buffer: null, err: "missing_gemini_key" };

  const voices = ["Charon", "Orus"];
  let lastErr = "gemini_tts_failed";

  for (const voiceName of voices) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Bacakan singkat dalam Bahasa Indonesia dengan suara pria dewasa yang tegas, hangat, dan ramah:\n\n${text}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName,
                  },
                },
              },
            },
          }),
        }
      );

      if (!res.ok) {
        lastErr = `gemini_${voiceName}_${res.status}`;
        continue;
      }

      const json = await res.json();
      const inlineData = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data as string | undefined;
      const mimeType = String(inlineData?.mimeType ?? "audio/L16;rate=24000");

      if (!base64Audio) {
        lastErr = `gemini_${voiceName}_empty`;
        continue;
      }

      const rateMatch = /rate=(\d+)/i.exec(mimeType);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : DEFAULT_SAMPLE_RATE;

      const pcmBytes = Buffer.from(base64Audio, "base64");
      return { buffer: buildWavFromPcm16(pcmBytes, sampleRate) };
    } catch (e) {
      lastErr =
        e instanceof Error
          ? `gemini_${voiceName}_${e.message.slice(0, 60)}`
          : `gemini_${voiceName}_err`;
    }
  }

  return { buffer: null, err: lastErr };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const rawText = String(body?.text ?? "").trim();
  const cleanText = cleanTextForSpeech(rawText);

  if (!cleanText) {
    return NextResponse.json({ error: "Teks kosong." }, { status: 400 });
  }

  // 1. Primary: Microsoft Edge Neural Indonesian Male Voice (ArdiNeural)
  const edgeRes = await synthesizeEdgeMaleMp3(cleanText);
  if (edgeRes.buffer) {
    return new NextResponse(new Uint8Array(edgeRes.buffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "X-TTS-Provider": "edge-ardi-male",
        "Cache-Control": "no-store",
      },
    });
  }

  // 2. Fallback: Gemini Male Voice (Charon / Orus)
  const geminiRes = await synthesizeGeminiMaleWav(cleanText);
  if (geminiRes.buffer) {
    return new NextResponse(new Uint8Array(geminiRes.buffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "X-TTS-Provider": "gemini-male",
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    {
      fallback: true,
      edgeError: edgeRes.err,
      geminiError: geminiRes.err,
      error: "Suara pria server sedang sibuk, mencoba lagi sebentar lagi.",
    },
    { status: 503 }
  );
}
