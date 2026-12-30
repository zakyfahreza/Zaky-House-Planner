import { NextResponse } from "next/server";

const DEFAULT_SAMPLE_RATE = 24000;

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[*_`~#]/g, "")
    .replace(/Rp\s*/gi, "rupiah ")
    .replace(/[•|]/g, ", ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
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
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBytes]);
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { fallback: true, error: "GEMINI_API_KEY belum tersedia." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const rawText = String(body?.text ?? "").trim();
  const cleanText = cleanTextForSpeech(rawText);

  if (!cleanText) {
    return NextResponse.json(
      { error: "Teks kosong." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Bacakan teks Bahasa Indonesia berikut dengan nada pria yang tenang, ramah, jelas, dan natural tanpa menambahkan kata lain:\n\n${cleanText}`,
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

    if (!res.ok) {
      return NextResponse.json(
        { fallback: true, error: `TTS status ${res.status}` },
        { status: 503 }
      );
    }

    const json = await res.json();
    const inlineData = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data as string | undefined;
    const mimeType = String(inlineData?.mimeType ?? "audio/L16;rate=24000");

    if (!base64Audio) {
      return NextResponse.json(
        { fallback: true, error: "Audio tidak tersedia." },
        { status: 503 }
      );
    }

    const rateMatch = /rate=(\d+)/i.exec(mimeType);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : DEFAULT_SAMPLE_RATE;

    const pcmBytes = Buffer.from(base64Audio, "base64");
    const wavBytes = buildWavFromPcm16(pcmBytes, sampleRate);

    return new NextResponse(new Uint8Array(wavBytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { fallback: true, error: "Gagal menghasilkan suara." },
      { status: 503 }
    );
  }
}
