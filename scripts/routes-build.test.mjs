import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const HAS_BUILD = fs.existsSync(path.join(DIST, 'index.html'));
const UNLISTED_PATHS = ['/oct2026parallax', '/nov2026island', '/dec2026uvlight'];
const DASH_RE = /[\u2013\u2014]/;

function readDist(relPath) {
  return fs.readFileSync(path.join(DIST, relPath), 'utf8');
}

function linkedAssets(html, attr, ext) {
  const matches = [...html.matchAll(new RegExp(`${attr}="([^"]+\\.${ext})"`, 'g'))];
  return matches.map((m) => m[1]);
}

function readLinkedCss(html) {
  return linkedAssets(html, 'href', 'css')
    .filter((href) => href.startsWith('/'))
    .map((href) => readDist(href.slice(1)))
    .join('\n');
}

function readLinkedJs(html) {
  return linkedAssets(html, 'src', 'js')
    .filter((src) => src.startsWith('/'))
    .map((src) => ({ src, content: readDist(src.slice(1)) }));
}

function extractTitle(html) {
  const match = html.match(/<title>([^<]+)<\/title>/);
  assert.ok(match, 'expected <title> tag');
  return match[1];
}

test('root homepage stays indexable with island hero, classic layout, and no unlisted links', { skip: !HAS_BUILD && 'run bun run build first' }, () => {
  const html = readDist('index.html');
  const css = readLinkedCss(html);
  const title = extractTitle(html);

  assert.equal(title, 'Philip Brocoum - Lead Software Engineer');
  assert.doesNotMatch(html, /<meta\s+name="robots"/i);
  assert.match(html, /class="c-island"/);
  assert.match(html, /Anastasiia Ku/);
  assert.doesNotMatch(html, /class="c-parallax"/);
  assert.doesNotMatch(html, /class="pnw"/);
  assert.doesNotMatch(css, /\.pnw-nav/);

  for (const unlisted of UNLISTED_PATHS) {
    assert.ok(!html.includes(unlisted), `root index.html must not link to ${unlisted}`);
  }
});

test('blog index contains no links to unlisted preview or archive routes', { skip: !HAS_BUILD && 'run bun run build first' }, () => {
  const blogHtml = readDist('blog/index.html');
  for (const unlisted of UNLISTED_PATHS) {
    assert.ok(!blogHtml.includes(unlisted), `blog/index.html must not link to ${unlisted}`);
  }
});

test('nov2026island is a live noindex Astro route with frozen snapshot deleted', { skip: !HAS_BUILD && 'run bun run build first' }, () => {
  const dirEntries = fs.readdirSync(path.join(DIST, 'nov2026island'));
  assert.deepEqual(dirEntries, ['index.html']);

  const html = readDist('nov2026island/index.html');
  const css = readLinkedCss(html);
  const title = extractTitle(html);

  assert.equal(title, 'Philip Brocoum - Nov 2026 Island Archive');
  assert.ok(!DASH_RE.test(title), 'title must not contain em or en dashes');
  assert.match(html, /<meta\s+name="robots"\s+content="noindex, nofollow"/i);
  assert.match(html, /class="c-island"/);
  assert.match(html, /Anastasiia Ku/);
  assert.doesNotMatch(html, /class="c-parallax"/);
  assert.doesNotMatch(html, /class="pnw"/);
  assert.doesNotMatch(css, /\.pnw-nav/);
});

test('oct2026parallax is noindex, omits 3D island credits, and excludes Three.js and PNW bundles', { skip: !HAS_BUILD && 'run bun run build first' }, () => {
  const html = readDist('oct2026parallax/index.html');
  const css = readLinkedCss(html);
  const scripts = readLinkedJs(html);
  const title = extractTitle(html);

  assert.equal(title, 'Philip Brocoum - Oct 2026 Parallax Archive');
  assert.ok(!DASH_RE.test(title), 'title must not contain em or en dashes');
  assert.match(html, /<meta\s+name="robots"\s+content="noindex, nofollow"/i);
  assert.match(html, /class="c-parallax"/);
  assert.doesNotMatch(html, /class="c-island"/);
  assert.doesNotMatch(html, /Anastasiia Ku/);
  assert.doesNotMatch(html, /class="pnw"/);
  assert.doesNotMatch(css, /\.pnw-nav/);

  for (const { src, content } of scripts) {
    assert.doesNotMatch(src, /IslandHero|island-scene/i, `unexpected island script ${src}`);
    assert.doesNotMatch(content, /island-scene|DRACOLoader|c-island__stage/, `unexpected island bundle content in ${src}`);
  }
});

test('dec2026uvlight is noindex, uses PNW fonts and styles, and excludes ParallaxLayout styles', { skip: !HAS_BUILD && 'run bun run build first' }, () => {
  const html = readDist('dec2026uvlight/index.html');
  const css = readLinkedCss(html);
  const title = extractTitle(html);

  assert.equal(title, 'Philip Brocoum - Dec 2026 UV Light Preview');
  assert.ok(!DASH_RE.test(title), 'title must not contain em or en dashes');
  assert.match(html, /<meta\s+name="robots"\s+content="noindex, nofollow"/i);
  assert.match(html, /class="c-island"/);
  assert.match(html, /class="pnw"/);
  assert.match(html, /family=Cinzel:/);
  assert.doesNotMatch(html, /family=Open\+Sans:/);
  assert.doesNotMatch(css, /body:has\(\.c-parallax,\s*\.c-island\)/);
});

test('newly added copy in footer credits and ContactForm fallback has no em/en dashes or stale directional wording', () => {
  const classicHomepage = fs.readFileSync(path.join(ROOT, 'src/components/ClassicHomepage.astro'), 'utf8');
  const creditsMatch = classicHomepage.match(/<Fragment slot="credits">([\s\S]*?)<\/Fragment>/);
  assert.ok(creditsMatch, 'expected credits slot in ClassicHomepage.astro');
  assert.ok(!DASH_RE.test(creditsMatch[1]), 'footer credits must not contain em or en dashes');

  const contactForm = fs.readFileSync(path.join(ROOT, 'src/components/ContactForm.astro'), 'utf8');
  const statusStrings = [...contactForm.matchAll(/status\.textContent\s*=\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(statusStrings.length >= 3, 'expected Turnstile status messages');
  for (const msg of statusStrings) {
    assert.ok(!DASH_RE.test(msg), `status copy must not contain em or en dashes: ${msg}`);
    assert.doesNotMatch(msg, /email link above/i, `status copy must stay layout-neutral: ${msg}`);
  }
});
