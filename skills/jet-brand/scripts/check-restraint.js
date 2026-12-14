/* Restraint check. Paste into the browser console on the finished screen, or
   run it from your own automation with page.evaluate().

   The rules in /jet-ui-quality and /jet-brand say what a screen may spend. This
   measures what it actually spent, on the rendered page, because the source
   declares colours and only the screen shows how many a person meets at once.

   Written after a screen passed every rule read from its source while carrying
   five competing colours in one card, and after the same budgets, stated only
   as prose, moved four measures out of eleven and made two worse. A number you
   can read past is not a budget.

   Usage:
     copy this file, paste into the console, press enter
     -> { pass: true }            nothing to do
     -> { pass: false, fail: [] } each entry names the measure and the number

   It cannot see everything. Nothing here judges whether the screen is useful,
   whether the copy is right, or whether the task can be finished. Those are the
   three passes in /jet-ui-review, and this does not replace them. */

(() => {
  const NEUTRAL_SPREAD = 16;      // ink is often faintly coloured; 12 misreads it
  const norm  = c => (String(c).match(/[\d.]+/g) || []).slice(0, 3).join(',');
  const alpha = c => { const m = String(c).match(/[\d.]+/g); return m && m.length > 3 ? +m[3] : 1; };
  const neutral = c => {
    const m = String(c).match(/[\d.]+/g);
    if (!m || alpha(c) === 0) return true;
    const [r, g, b] = m.map(Number);
    return Math.max(r, g, b) - Math.min(r, g, b) < NEUTRAL_SPREAD;
  };
  const huesIn = root => {
    const out = new Set();
    const walk = el => {
      if (el.offsetParent === null && el !== document.body && !el.ownerSVGElement) return;
      const cs = getComputedStyle(el);
      [cs.color, cs.backgroundColor, cs.borderTopColor, cs.fill, cs.stroke].forEach(c => {
        if (c && c !== 'none' && !neutral(c)) out.add(norm(c));
      });
    };
    walk(root); root.querySelectorAll('*').forEach(walk);
    return out;
  };
  const vis = s => [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null);
  const R = { measured: {}, fail: [] };

  // ---- one colour, one meaning --------------------------------------------
  // The rule that matters is not how many colours a page uses, it is whether a
  // hue means the same thing everywhere. Two dashboards measured 9 and 14 and
  // the richer one was better; a hue meaning category here and status there is
  // what makes a page confusing.
  const regions = vis('.card, section, [class*="card"]');
  const where = {};
  regions.forEach((r, i) => huesIn(r).forEach(h => (where[h] = where[h] || new Set()).add(i)));
  R.measured.coloursOnScreen = Object.keys(where).length;
  const spread = Object.entries(where).filter(([, s]) => s.size >= 3).map(([h, s]) => `${h} in ${s.size} regions`);
  R.measured.hueSpread = spread;
  if (spread.length) {
    R.fail.push(`a hue appears across many regions (${spread.join('; ')}); check it carries ` +
                `one meaning everywhere and is not both a category and a status`);
  }

  const nonChart = vis('.card, [class*="card"], tbody tr, li').filter(e => !e.querySelector('svg'));
  const worst = nonChart.map(c => ({ el: c, n: huesIn(c).size })).sort((a, b) => b.n - a.n)[0];
  if (worst) {
    R.measured.busiestComponent = worst.n;
    if (worst.n > 2) R.fail.push(`a non-chart component carries ${worst.n} non-neutral colours, budget is 2`);
  }

  // ---- colour has to cover area -------------------------------------------
  [...document.querySelectorAll('[fill-opacity]')].forEach(el => {
    const v = parseFloat(el.getAttribute('fill-opacity'));
    if (v > 0 && v < 0.18) R.fail.push(`area fill-opacity ${v} below the 0.18 floor; colour lives in the stroke`);
  });

  // ---- density -------------------------------------------------------------
  const rows = vis('tbody tr');
  if (rows.length) {
    const hs = [...new Set(rows.map(r => Math.round(r.getBoundingClientRect().height)))];
    R.measured.rowHeights = hs;
    const bad = hs.filter(h => h < 44 || h > 52);
    if (bad.length) R.fail.push(`table rows outside 44 to 52px: ${bad}`);
  }

  // ---- type scale ----------------------------------------------------------
  const cs = getComputedStyle(document.documentElement);
  const scale = new Set();
  ['--fs-xs','--fs-sm','--fs-base','--fs-md','--fs-lg','--fs-xl','--fs-2xl','--fs-3xl'].forEach(t => {
    const raw = cs.getPropertyValue(t).trim(); if (!raw) return;
    const d = document.createElement('div'); d.style.fontSize = raw; document.body.appendChild(d);
    scale.add(Math.round(parseFloat(getComputedStyle(d).fontSize) * 10) / 10); d.remove();
  });
  // An icon's font-size is its drawn size, tied to the opsz axis, not a step in
  // the type scale. Counting the glyph as text reported a correct app bar as
  // carrying a size off the scale.
  const isIcon = cs => /material symbols|material icons/i.test(cs.fontFamily);
  const rendered = new Set();
  document.querySelectorAll('*').forEach(el => {
    if (el.offsetParent === null || !el.textContent || !el.textContent.trim()) return;
    if (el.children.length && ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const cs = getComputedStyle(el);
    if (isIcon(cs)) return;
    rendered.add(Math.round(parseFloat(cs.fontSize) * 10) / 10);
  });
  const off = [...rendered].filter(s => !scale.has(s)).sort((a, b) => a - b);
  R.measured.typeSizes = rendered.size;
  R.measured.offScale = off;
  if (rendered.size > 5) R.fail.push(`${rendered.size} distinct type sizes rendered, budget is 5`);
  if (off.length)        R.fail.push(`type sizes off the declared scale: ${off}`);

  // ---- controls in a row share one baseline -------------------------------
  // Compare only what is painted. A bare icon button draws no box, so its top
  // edge is not something a person can see out of line: two such buttons at 40px
  // and 44px, both centred, put their glyphs on exactly the same pixel. Measuring
  // the box reported that correct pair as misaligned.
  const painted = e => {
    const cs = getComputedStyle(e);
    const bg = (cs.backgroundColor.match(/[\d.]+/g) || []);
    const opaque = bg.length < 4 || Number(bg[3]) > 0;
    return (cs.backgroundColor !== 'transparent' && opaque) || parseFloat(cs.borderTopWidth) > 0;
  };
  const controls = vis('select, input, button, [role="tablist"], .seg')
    .filter(e => e.getBoundingClientRect().height >= 30 && painted(e));
  const band = {};
  controls.forEach(e => {
    const t = Math.round(e.getBoundingClientRect().top);
    (band[Math.round(t / 24) * 24] = band[Math.round(t / 24) * 24] || []).push(t);
  });
  Object.values(band).filter(g => g.length > 1).forEach(g => {
    const tops = [...new Set(g)];
    if (tops.length > 1) {
      R.fail.push(`controls in one row sit on ${tops.length} baselines, ` +
                  `${Math.max(...tops) - Math.min(...tops)}px apart: ${tops}`);
    }
  });

  // ---- explanatory prose ---------------------------------------------------
  const notes = vis('p, .note, .hint, .sub, [class*="note"], [class*="sub"], [class*="cap"]')
    .filter(e => e.textContent.trim().length > 25 && !e.querySelector('p'));
  R.measured.explanatoryParagraphs = notes.length;
  if (notes.length > 3) R.fail.push(`${notes.length} explanatory paragraphs; each has to change how a number is read`);
  notes.forEach(e => {
    const card = e.closest('.card, section, article') || document;
    const head = card.querySelector('h1,h2,h3,h4,[class*="title"]');
    if (!head) return;
    const hw = new Set((head.textContent.toLowerCase().match(/[a-z]{4,}/g) || []));
    const nw = (e.textContent.toLowerCase().match(/[a-z]{4,}/g) || []);
    if (nw.length && nw.filter(w => hw.has(w)).length / nw.length > 0.3) {
      R.fail.push(`a paragraph restates the heading above it: "${e.textContent.trim().slice(0, 50)}"`);
    }
  });

  // ---- the cheap correctness ones ------------------------------------------
  if (!document.querySelector('meta[charset]')) R.fail.push('no <meta charset>');
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) R.fail.push('the page scrolls horizontally');
  const hdr = document.querySelector('header, .hdr');
  if (hdr && /\b\d{1,2}:\d{2}\b|\bv\d+\.\d+/.test(hdr.innerText)) {
    R.fail.push('a clock time or version string sits in the app bar');
  }
  // A file input is meant to be visually hidden behind a styled label; that is the
  // pattern /jet-ui-quality asks for, and measuring the input rather than the label
  // it hides behind reported the correct build as a failure.
  const hidden = el => {
    const r = el.getBoundingClientRect();
    return (r.width <= 1 && r.height <= 1) || getComputedStyle(el).clipPath !== 'none';
  };
  const small = [];
  document.querySelectorAll('button, a, input, select, textarea, [tabindex]').forEach(el => {
    if (el.offsetParent === null || hidden(el) || el.closest('label')) return;
    const r = el.getBoundingClientRect();
    const a = getComputedStyle(el, '::after');
    let h = r.height;
    if (a.content && a.content !== 'none' && a.position === 'absolute') {
      h = r.height - (parseFloat(a.top) || 0) - (parseFloat(a.bottom) || 0);
    }
    if (h > 0 && h < 44) small.push((el.id || String(el.className).split(' ')[0] || el.tagName) + ' ' + Math.round(h));
  });
  if (small.length) R.fail.push(`${small.length} target(s) under 44px: ${[...new Set(small)].slice(0, 5)}`);

  R.pass = R.fail.length === 0;
  return R;
})();
