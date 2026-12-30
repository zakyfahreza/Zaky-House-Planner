import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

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
    .slice(0, 900);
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

async function synthesizeEdgeMaleMp3(text: string): Promise<Buffer | null> {
  try {
    const tts = new MsEdgeTTS();
    await Promise.race([
      tts.setMetadata(
        "id-ID-ArdiNeural",
        OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
      ),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Edge TTS metadata timeout")), 5000)
      ),
    ]);

    const { audioStream } = tts.toStream(text);
    const mp3Buffer = await Promise.race([
      (async () => {
        const chunks: Buffer[] = [];
        for await (const chunk of audioStream) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        return Buffer.concat(chunks);
      })(),
      new Promise<Buffer>((_, reject) =>
        setTimeout(() => reject(new Error("Edge TTS stream timeout")), 7000)
      ),
    ]);

    tts.close();
    return mp3Buffer.length > 0 ? mp3Buffer : null;
  } catch {
    return null;
  }
}

async function synthesizeGeminiMaleWav(text: string): Promise<Buffer | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Bacakan teks Bahasa Indonesia berikut dengan nada pria yang tenang, ramah, jelas, dan natural:\n\n${text}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: "Charon",
                },
              },
            },
          },
        }),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const inlineData = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data as string | undefined;
    const mimeType = String(inlineData?.mimeType ?? "audio/L16;rate=24000");

    if (!base64Audio) return null;

    const rateMatch = /rate=(\d+)/i.exec(mimeType);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : DEFAULT_SAMPLE_RATE;

    const pcmBytes = Buffer.from(base64Audio, "base64");
    return buildWavFromPcm16(pcmBytes, sampleRate);
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const rawText = String(body?.text ?? "").trim();
  const cleanText = cleanTextForSpeech(rawText);

  if (!cleanText) {
    return NextResponse.json({ error: "Teks kosong." }, { status: 400 });
  }

  // 1. Primary: Microsoft Edge Neural Indonesian Male Voice (ArdiNeural) - cepat & ringan (MP3)
  const mp3Bytes = await synthesizeEdgeMaleMp3(cleanText);
  if (mp3Bytes) {
    return new NextResponse(new Uint8Array(mp3Bytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  }

  // 2. Fallback: Gemini Male Voice (Charon)
  const wavBytes = await synthesizeGeminiMaleWav(cleanText);
  if (wavBytes) {
    return new NextResponse(new Uint8Array(wavBytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    { fallback: true, error: "Gagal menghasilkan audio suara pria." },
    { status: 503 }
  );
}
