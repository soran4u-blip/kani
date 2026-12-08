// Voice round trip, no microphone needed: `npx tsx src/modules/voice/voice.check.ts`
// Speaks a sentence with the configured provider, transcribes the audio back,
// and prints both so Sorani quality can be judged. Uses a few cents of credit.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VOICE_OPTIONS } from '@kac/shared';
import { voiceProvider } from './providers.js';

const provider = voiceProvider();
console.log(`provider: ${provider.name} (transcribe: ${provider.canTranscribe}, speak: ${provider.canSpeak})`);
if (provider.name !== 'openai') {
  console.log('Set VOICE_PROVIDER=openai and VOICE_API_KEY in .env first.');
  process.exit(1);
}

const samples = [
  { language: 'ckb' as const, text: 'سڵاو، ئەمڕۆ ڕۆژێکی خۆش بوو. چوومە پیاسە لە نزیک ڕووبارەکە.' },
  { language: 'en' as const, text: 'Hello, today was a lovely day. I went for a walk by the river.' },
];

for (const { language, text } of samples) {
  const spoken = await provider.speak(text, VOICE_OPTIONS[0], language);
  const file = join(tmpdir(), `voice-check-${language}.mp3`);
  writeFileSync(file, spoken.audio);
  const heard = await provider.transcribe(spoken.audio, spoken.mimeType, language);
  console.log(`\n[${language}] sent:  ${text}\n[${language}] heard: ${heard}\n[${language}] audio: ${file}`);
}
