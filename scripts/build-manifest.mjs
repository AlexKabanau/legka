#!/usr/bin/env node
/**
 * Пишет public/manifest.webmanifest с учётом NEXT_PUBLIC_BASE_PATH.
 * Файловый манифест Next (app/manifest.ts) в статическом экспорте не добавляет basePath к ссылке в <head>,
 * поэтому манифест генерируется отдельно, а ссылка на него задаётся в metadata.manifest.
 */
import fs from 'node:fs';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const manifest = {
  name: 'Лёгка',
  short_name: 'Лёгка',
  description: 'Контроль веса, питания и активности',
  id: `${base}/`,
  start_url: `${base}/plan/`,
  scope: `${base}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#F0F4F8',
  theme_color: '#2B8CBE',
  lang: 'ru',
  icons: [
    { src: `${base}/icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `${base}/icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `${base}/icons/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/manifest.webmanifest', JSON.stringify(manifest, null, 2));
console.log(`manifest: scope ${manifest.scope}`);
