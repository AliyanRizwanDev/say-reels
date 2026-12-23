// npm run e2e: the whole flow in a real Chrome. Sample script, upload a voice, time it with Whisper,
// add a picture, a clip and a paint, export, and check the MP4. Needs macOS (for `say`), ffmpeg and Chrome.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const F = join(import.meta.dirname, '.fixtures');
execFileSync(join(import.meta.dirname, 'fixtures.sh'), { stdio: 'inherit' });

const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const step = (s) => console.log(`- ${s}`);
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, acceptDownloads: true });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:5199/#/studio');
  await page.getByRole('button', { name: 'Try the sample' }).click();
  await page.getByRole('button', { name: 'Next: voice' }).click();
  await page.locator('input[type=file]').first().setInputFiles(join(F, 'voice.wav'));
  await page.waitForSelector('.waveform');
  step('voice uploaded');
  await page.getByRole('button', { name: 'Next: timing' }).click();
  await page.getByRole('button', { name: 'Find the word timings' }).click();
  await page.waitForSelector('.beat-times', { timeout: 240_000 });
  const matched = Number((await page.locator('.figures > div').nth(1).innerText()).match(/(\d+)%/)?.[1]);
  step(`words matched: ${matched}%`);
  if (!(matched >= 90)) throw new Error(`expected at least 90% of words matched, got ${matched}%`);
  await page.getByRole('button', { name: 'Next: visuals' }).click();
  const rows = page.locator('.visual-row input[type=file]');
  await rows.nth(1).setInputFiles(join(F, 'tall.png'));
  await page.waitForTimeout(400);
  await rows.nth(2).setInputFiles(join(F, 'clip.mp4'));
  await page.waitForTimeout(600);
  await page.locator('.visual-row').nth(3).locator('.swatch').nth(2).click();
  step('visuals set');
  await page.getByRole('button', { name: 'Next: style' }).click();
  await page.getByRole('button', { name: 'Next: export' }).click();
  await page.getByRole('button', { name: 'Export MP4' }).click();
  await page.waitForSelector('.export-result', { timeout: 300_000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download MP4' }).click()]);
  const out = join(mkdtempSync(join(tmpdir(), 'say-reels-')), 'out.mp4');
  await dl.saveAs(out);
  const probe = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height', '-of', 'csv=p=0', out]).toString().trim();
  step(`exported ${out}: ${probe.replace(/\n/g, ' | ')}`);
  if (!probe.includes('h264,1080,1920') || !probe.includes('aac')) throw new Error('expected H.264 1080x1920 with AAC');
  if (errors.length) throw new Error(`page errors: ${errors.join('; ')}`);
  console.log('e2e passed');
} finally {
  await browser.close();
  await server.close();
}
