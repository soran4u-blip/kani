import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexPath = path.resolve(__dirname, '../dist/index.html');

if (!fs.existsSync(indexPath)) {
  console.warn('[pwa] dist/index.html not found, skipping head injection.');
  process.exit(0);
}

const APP_TITLE = 'Kurdish AI Companion (Hawrê)';
const APP_DESCRIPTION =
  'Sorani-first Kurdish AI companion with 3D mountain valley, persistent memory notebook, daily moments, and journal.';

let html = fs.readFileSync(indexPath, 'utf8');

// Normalize <title>
if (/<title>[\s\S]*?<\/title>/i.test(html)) {
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${APP_TITLE}</title>`);
} else {
  html = html.replace('</head>', `  <title>${APP_TITLE}</title>\n</head>`);
}

const headTags = [
  `<meta name="description" content="${APP_DESCRIPTION}" />`,
  `<meta property="og:title" content="${APP_TITLE}" />`,
  `<meta property="og:description" content="${APP_DESCRIPTION}" />`,
  `<meta property="og:type" content="website" />`,
  `<meta name="theme-color" content="#2B6655" />`,
  `<meta name="apple-mobile-web-app-capable" content="yes" />`,
  `<meta name="apple-mobile-web-app-status-bar-style" content="default" />`,
  `<meta name="apple-mobile-web-app-title" content="Hawrê" />`,
  `<link rel="manifest" href="/manifest.webmanifest" />`,
  `<link rel="icon" type="image/svg+xml" href="/icon.svg" />`,
  `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
];

// Avoid duplicating tags if run twice
const missing = headTags.filter((tag) => {
  const keyMatch = tag.match(/(?:name|property|rel)="([^"]+)"/);
  return !keyMatch || !html.includes(keyMatch[0]);
});

if (missing.length > 0) {
  html = html.replace('</head>', `  ${missing.join('\n  ')}\n</head>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log(`[pwa] Injected PWA & OpenGraph metadata into ${indexPath}`);
