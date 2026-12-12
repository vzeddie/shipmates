#!/usr/bin/env node
'use strict';
// Builds dist/shipmates.html: index.html with its scripts and fonts inlined,
// so the whole game is one file that runs offline. No dependencies.
//
//   node build.js            build, inlining fonts if the network allows
//   node build.js --no-fonts skip the font step (keeps the Google Fonts link)
//   node build.js --strict   fail instead of falling back if fonts can't be fetched
//
// Reads GITHUB_SHA and SHIPMATES_VERSION (e.g. v1.7) to stamp the About section.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist', 'shipmates.html');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Inline <script src="x.js"></script> from local files.
function inlineScripts(html, read) {
  return html.replace(/<script\s+src="([^"#?]+)"\s*><\/script>/g, (_, src) => {
    if (/^(https?:)?\/\//.test(src)) throw new Error('Remote script not inlined: ' + src);
    const code = read(src);
    // A literal "</script" inside the code would end the tag early.
    return '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
  });
}

// Replace the Google Fonts <link> with a <style> holding base64 latin faces.
async function inlineFonts(html, fetchImpl) {
  const re = /<link\s+href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"\s+rel="stylesheet">/;
  const m = html.match(re);
  if (!m) return { html, count: 0 };
  const cssRes = await fetchImpl(m[1].replace(/&amp;/g, '&'), { headers: { 'User-Agent': UA } });
  if (!cssRes.ok) throw new Error('Font CSS request failed: ' + cssRes.status);
  const css = await cssRes.text();
  // Google splits each face by unicode range, with a /* subset */ comment before each block.
  const blocks = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)]
    .filter(b => b[1] === 'latin' || b[1] === 'latin-ext')
    .map(b => b[2]);
  if (!blocks.length) throw new Error('No latin font faces found in the font CSS');
  const cache = new Map();
  const out = [];
  for (const block of blocks) {
    let body = block;
    for (const u of [...block.matchAll(/url\((https:\/\/[^)]+)\)/g)].map(x => x[1])) {
      if (!cache.has(u)) {
        const r = await fetchImpl(u, { headers: { 'User-Agent': UA } });
        if (!r.ok) throw new Error('Font file request failed: ' + r.status + ' ' + u);
        const buf = Buffer.from(await r.arrayBuffer());
        const mime = /\.woff2(\?|$)/.test(u) ? 'font/woff2' : /\.woff(\?|$)/.test(u) ? 'font/woff' : 'font/ttf';
        cache.set(u, 'data:' + mime + ';base64,' + buf.toString('base64'));
      }
      body = body.split(u).join(cache.get(u));
    }
    out.push(body);
  }
  return { html: html.replace(re, () => '<style>' + out.join('\n') + '</style>'), count: out.length };
}

// Cheap checks that the output is really one self-contained, parseable file.
function verify(html, fontsExpected) {
  const problems = [];
  if (/<script\s+src=/i.test(html)) problems.push('a <script src> is still there');
  if (fontsExpected && /<link[^>]+rel="stylesheet"/i.test(html)) {
    problems.push('a stylesheet <link> is still there (fonts were not inlined)');
  }
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]);
  if (!scripts.length) problems.push('no inline scripts found');
  scripts.forEach((code, i) => {
    try { new vm.Script(code, { filename: 'inline-script-' + i + '.js' }); }
    catch (e) { problems.push('inline script ' + i + ' does not parse: ' + e.message); }
  });
  return problems;
}

// The Chinese text must keep every {placeholder} of the English: in the game's content they decide who an event
// names, so a dropped one changes the game. UI text may leave out a value it doesn't need.
function checkZh(read) {
  const ctx = { globalThis: null };
  ctx.globalThis = ctx;
  vm.runInNewContext(read('content.js') + '\n' + read('zh.js'), ctx);
  const { CONTENT, UI } = ctx.ShipLang, ph = s => (s.match(/\{\w+\}/g) || []).sort(), tags = s => (s.match(/<[^>]+>/g) || []).sort().join('');
  const problems = [];
  for (const [k, v] of Object.entries(CONTENT)) if (ph(k).join() !== ph(v).join()) problems.push('zh.js placeholders differ: ' + k);
  for (const [k, v] of Object.entries(UI)) {
    if (ph(v).some(x => !ph(k).includes(x))) problems.push('zh.js has a placeholder the English lacks: ' + k);
    if (tags(k) !== tags(v)) problems.push('zh.js tags differ: ' + k);
  }
  return problems;
}

async function main() {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const zh = checkZh(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  if (zh.length) { zh.forEach(p => console.error('::error::' + p)); process.exit(1); }
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  html = inlineScripts(html, f => fs.readFileSync(path.join(ROOT, f), 'utf8'));

  let fontsExpected = false;
  if (!args.includes('--no-fonts')) {
    try {
      const r = await inlineFonts(html, fetch);
      html = r.html;
      fontsExpected = true;
      console.log('Inlined ' + r.count + ' font faces.');
    } catch (e) {
      if (strict) throw e;
      console.log('::warning::Fonts not inlined, so the page uses Google Fonts online and system fonts offline. ' + e.message);
    }
  }

  const sha = (process.env.GITHUB_SHA || '').slice(0, 7);
  // The About section shows these. An unbuilt index.html keeps the placeholders and says it's a development copy.
  html = html.replace('__VERSION__', () => process.env.SHIPMATES_VERSION || 'dev').replace('__COMMIT__', () => sha).replace('__DATE__', () => new Date().toISOString().slice(0, 10));
  const stamp = '<!-- Shipmates single-file build' + (sha ? ' from ' + sha : '') + ' -->\n';
  html = html.replace(/^(<!doctype html>\s*)/i, '$1' + stamp);

  const problems = verify(html, fontsExpected);
  if (problems.length) { problems.forEach(p => console.error('::error::' + p)); process.exit(1); }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log('Wrote ' + path.relative(ROOT, OUT) + ' (' + (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB)');
}

module.exports = { inlineScripts, inlineFonts, verify, checkZh };
if (require.main === module) main().catch(e => { console.error('::error::' + e.message); process.exit(1); });
