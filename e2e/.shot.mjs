import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('file://' + process.argv[2]);
await p.waitForLoadState('networkidle');
await p.waitForTimeout(3000);
await p.screenshot({ path: process.argv[3], fullPage: true });
await b.close();
