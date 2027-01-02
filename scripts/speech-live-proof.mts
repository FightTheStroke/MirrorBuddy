/**
 * Live proof of the EU captions path: mints a token like /api/speech/token, then
 * feeds 16 kHz mono PCM WAV files through the real Speech SDK with the browser
 * code's locale mapping and phrase hints.
 * Usage: AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=swedencentral \
 *   npx tsx scripts/speech-live-proof.mts it=it.wav en=en.wav
 */
import fs from 'node:fs';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import * as localeModule from '../apps/web/src/lib/voice/eu-speech/locale.ts';

// tsx exposes the TS module as CJS, so named exports may sit under `default`.
type LocaleApi = typeof localeModule;
const { speechLocaleFor, phraseHintsFor } = ((localeModule as unknown as { default?: LocaleApi })
  .default ?? localeModule) as LocaleApi;

const key = process.env.AZURE_SPEECH_KEY;
const region = process.env.AZURE_SPEECH_REGION ?? 'swedencentral';
if (!key) throw new Error('AZURE_SPEECH_KEY missing');

async function mintToken(): Promise<string> {
  const res = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': key as string, 'Content-Length': '0' },
  });
  if (!res.ok) throw new Error(`token mint failed: ${res.status}`);
  return res.text();
}

async function recognize(locale: string, wavPath: string) {
  const token = await mintToken();
  const config = sdk.SpeechConfig.fromAuthorizationToken(token, region);
  config.speechRecognitionLanguage = speechLocaleFor(locale);
  const push = sdk.AudioInputStream.createPushStream(
    sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1),
  );
  const rec = new sdk.SpeechRecognizer(config, sdk.AudioConfig.fromStreamInput(push));
  sdk.PhraseListGrammar.fromRecognizer(rec).addPhrases(phraseHintsFor(locale));

  const texts: string[] = [];
  let closedAt = 0;
  let lastFinalAt = 0;
  const done = new Promise<void>((resolve) => {
    rec.recognized = (_s, e) => {
      if (e.result.reason === sdk.ResultReason.RecognizedSpeech) {
        texts.push(e.result.text);
        lastFinalAt = Date.now();
      }
    };
    rec.canceled = () => resolve();
    rec.sessionStopped = () => resolve();
  });
  await new Promise<void>((ok, ko) => rec.startContinuousRecognitionAsync(ok, ko));

  const pcm = fs.readFileSync(wavPath).subarray(44);
  const chunk = 3200; // 100 ms, paced like a live microphone
  for (let i = 0; i < pcm.length; i += chunk) {
    push.write(
      pcm
        .subarray(i, i + chunk)
        .buffer.slice(
          pcm.byteOffset + 44 + i,
          pcm.byteOffset + 44 + i + Math.min(chunk, pcm.length - i),
        ),
    );
    await new Promise((r) => setTimeout(r, 100));
  }
  push.write(new ArrayBuffer(16000 * 2)); // 1 s of silence so the final result closes
  closedAt = Date.now();
  await new Promise((r) => setTimeout(r, 4000));
  push.close();
  await Promise.race([done, new Promise((r) => setTimeout(r, 3000))]);
  await new Promise<void>((ok) => rec.stopContinuousRecognitionAsync(ok, ok));
  rec.close();
  return { text: texts.join(' '), latencyMs: lastFinalAt ? lastFinalAt - closedAt : null };
}

for (const arg of process.argv.slice(2)) {
  const [locale, file] = arg.split('=');
  const { text, latencyMs } = await recognize(locale, file);
  console.log(
    `${speechLocaleFor(locale)} | ${latencyMs}ms after end of audio+1s silence | ${JSON.stringify(text)}`,
  );
}
