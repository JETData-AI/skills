/* JET Starter kit: one spec file in, a whole app out.
     node kit.mjs spec.mjs --dry      show what the sample data looks like; writes nothing
     node kit.mjs spec.mjs            build: forms, fields, sample data (only into empty forms), pages; then verify
     node kit.mjs spec.mjs --pages    re-send the pages only (after changing labels, columns or charts in the spec)
     node kit.mjs --check             sign in, confirm the account can build, list the apps already in the project
     node kit.mjs spec.mjs --mine     as the build, for an app of this name that was built earlier from another folder
   It only ever creates and updates inside the spec's own app group, and refuses an app name that is already
   in the project unless this folder built it. It deletes nothing. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const T0 = Date.now();
const lap = (m) => console.log(('[' + ((Date.now() - T0) / 1000).toFixed(1) + 's]').padEnd(9) + m);
const args = process.argv.slice(2);
const specPath = args.find((a) => !a.startsWith('--'));
const DRY = args.includes('--dry'), PAGES_ONLY = args.includes('--pages'), MINE = args.includes('--mine');
/* a failure stops with one plain line; whatever was already made stays, and a re-run continues from it */
const stop = (e) => { console.error('\nSTOPPED: ' + ((e && e.message) || e) + '\n(Nothing is deleted or duplicated. After fixing the cause, the same command continues where it stopped.)'); process.exitCode = 1; setTimeout(() => process.exit(1), 300); };
process.on('uncaughtException', stop); process.on('unhandledRejection', stop);
const halt = async (msg) => { stop(new Error(msg)); await new Promise(() => {}); };
async function signIn() {
  const jet = await import('./jet.mjs');
  const me = await jet.auth();
  const type = String((me.user && me.user.user_type) || me.user_type || '').toLowerCase();
  return { ...jet, type, name: (me.user && me.user.username) || '' };
}
if (args.includes('--check')) {
  const j = await signIn();
  const fr = await j.call('getForms', {}); const all = fr.data || fr.forms || [];
  const apps = {};
  for (const f of all) (apps[f.group_name || '(no app)'] = apps[f.group_name || '(no app)'] || []).push(f.form_name);
  console.log('Connected to project ' + j.PROJECT + ' at ' + j.HOST + ' as ' + j.name + ' (' + (j.type || 'user') + ').');
  console.log(j.type === 'admin' ? 'This account can build apps.' : 'This account is NOT a project admin: it cannot build apps. Ask the project admin.');
  const names = Object.keys(apps);
  console.log(names.length ? 'Apps already in the project (do not reuse these names):' : 'The project has no apps yet.');
  for (const n of names) console.log('  - ' + n + ': ' + apps[n].join(', '));
  /* leave by itself, never process.exit() right after a network call: on Windows that can end with a harmless but alarming "Assertion failed" line */
  process.exitCode = j.type === 'admin' ? 0 : 1;
  await new Promise((r) => setTimeout(r, 400));
  process.exit();
}
if (!specPath) { console.error('usage: node kit.mjs <spec.mjs> [--dry | --pages | --mine]   or   node kit.mjs --check'); process.exit(1); }
const spec = (await import(pathToFileURL(path.resolve(specPath)).href)).default;

/* ---- check the spec before touching the server ---- */
const TYPES = ['text', 'textarea', 'numeric', 'currency', 'email', 'url', 'date', 'datetime', 'dropdownprepopulated', 'file'];
const problems = [];
const bad = (m) => problems.push(m);
if (!spec.group || !String(spec.group).trim()) bad('spec.group (the app name) is missing');
if (!spec.dashboard || !/dashboard/i.test(spec.dashboard.name || '')) bad('spec.dashboard.name must contain the word "Dashboard" (JET opens that page first)');
if (!Array.isArray(spec.forms) || !spec.forms.length) bad('spec.forms needs at least one form');
const names = new Set([spec.dashboard && spec.dashboard.name]);
function checkFields(label, fields) {
  const seen = new Set();
  for (const d of fields || []) {
    const [n, l, t, o] = d;
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(n || '')) bad(label + ': field name "' + n + '" must be letters, digits and _ only, starting with a letter');
    if (/^(description|id_row|id|owner)$/i.test(n || '')) bad(label + ': field name "' + n + '" is kept for JET\'s own use; pick another (for example Details)');
    if (seen.has(n)) bad(label + ': field "' + n + '" is listed twice'); seen.add(n);
    if (!l) bad(label + ': field "' + n + '" has no label');
    if (!TYPES.includes(t)) bad(label + ': field "' + n + '" has type "' + t + '"; use one of ' + TYPES.join(', '));
    if (t === 'dropdownprepopulated' && (!Array.isArray(o) || !o.length)) bad(label + ': dropdown "' + n + '" needs its list of options');
    if (Array.isArray(o) && o.some((x) => String(x).includes(','))) bad(label + ': an option of "' + n + '" contains a comma; options cannot contain commas');
  }
  return seen;
}
for (const f of spec.forms || []) {
  if (!f.key || !f.name || !f.one || !f.plural) bad('each form needs key, name, one and plural');
  if (f.name === spec.group) bad('form "' + f.name + '" has the same name as the app; name it for what it holds');
  if (names.has(f.name)) bad('two forms are named "' + f.name + '"'); names.add(f.name);
  const have = checkFields(f.name, f.fields);
  for (const k of ['code', 'title', 'status', 'due', 'date', 'amount']) if (f[k] && !have.has(f[k])) bad(f.name + ': ' + k + ' points at "' + f[k] + '", which is not one of its fields');
  for (const n of [...(f.cols || []), ...(f.bars || [])]) if (!have.has(n)) bad(f.name + ': cols/bars name "' + n + '", which is not one of its fields');
  if (!f.code || !f.title) bad(f.name + ': set code and title (the two fields that identify a record)');
  if (!f.cols || !f.cols.length) bad(f.name + ': cols (the table columns) is empty');
  if (f.sub) {
    if (!f.sub.name || !f.sub.one || !f.sub.plural) bad(f.name + ': its log needs name, one and plural');
    if (names.has(f.sub.name)) bad('two forms are named "' + f.sub.name + '"'); names.add(f.sub.name);
    const sh = checkFields(f.sub.name, f.sub.fields);
    for (const k of ['when', 'what', 'who', 'note', 'status']) if (f.sub[k] && !sh.has(f.sub[k])) bad(f.sub.name + ': ' + k + ' points at "' + f.sub[k] + '", which is not one of its fields');
  }
}
if (problems.length) { console.error('The spec needs fixing before anything is built:\n- ' + problems.join('\n- ')); process.exit(1); }

/* ---- sample data: generate, check against the spec, summarise ---- */
const data = spec.seed ? spec.seed() : {};
const count = (rows, k) => { const m = {}; for (const r of rows) { const v = r[k] === undefined || r[k] === '' ? '(blank)' : r[k]; m[v] = (m[v] || 0) + 1; } return m; };
const jetDate = (s) => { const m = String(s || '').match(/^(\d{4})\/(\d{2})\/(\d{2})(?: (\d{2}):(\d{2}))?$/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; };
let dataProblems = 0;
const hints = [];
for (const f of spec.forms) {
  const rows = data[f.key] || [];
  const fieldNames = new Set(f.fields.map((d) => d[0])), opts = Object.fromEntries(f.fields.filter((d) => d[3]).map((d) => [d[0], d[3]]));
  const types = Object.fromEntries(f.fields.map((d) => [d[0], d[2]]));
  const issues = new Set();
  for (const r of rows) for (const [k, v] of Object.entries(r)) {
    if (k === '_sub') continue;
    if (!fieldNames.has(k)) issues.add('value for "' + k + '", which is not a field');
    else if (opts[k] && v !== '' && !opts[k].includes(v)) issues.add('"' + v + '" is not an option of ' + k);
    else if ((types[k] === 'date' || types[k] === 'datetime') && v !== '' && !jetDate(v)) issues.add(k + ' "' + v + '" is not YYYY/MM/DD' + (types[k] === 'datetime' ? ' HH:MM' : ''));
  }
  const subN = rows.reduce((a, r) => a + (r._sub || []).length, 0);
  console.log('\n' + f.name + ': ' + rows.length + ' ' + f.plural + (f.sub ? ', ' + subN + ' ' + f.sub.plural : ''));
  if (f.status) {
    console.log('  by ' + f.status + ': ' + JSON.stringify(count(rows, f.status)));
    if (f.due) { const now = new Date(), closed = [...(f.done || []), ...(f.bad || [])];
      const open = rows.filter((r) => !closed.includes(r[f.status])), late = open.filter((r) => { const d = jetDate(r[f.due]); return d && d < now; });
      console.log('  open ' + open.length + ', of which overdue ' + late.length);
      if (open.length && late.length > Math.max(3, open.length * 0.2)) hints.push(f.name + ': ' + late.length + ' of ' + open.length + ' open records are overdue; aim for 1 to ' + Math.max(3, Math.round(open.length * 0.15)) + ' (give open records due dates ahead of today)');
      if (open.length >= 8 && !late.length) hints.push(f.name + ': nothing is overdue; make 2 or 3 open records overdue so that tile has something to show'); }
    const sc = count(rows, f.status), statusOpts = (f.fields.find((d) => d[0] === f.status) || [])[3] || [];
    for (const o of statusOpts) if (!sc[o] && rows.length >= 15) hints.push(f.name + ': no record has the status "' + o + '"');
    for (const [k, n] of Object.entries(sc)) if (rows.length >= 15 && n > rows.length * 0.6) hints.push(f.name + ': ' + n + ' of ' + rows.length + ' records are "' + k + '"; spread them more');
    const closedAll = [...(f.done || []), ...(f.bad || [])], openN = rows.filter((r) => !closedAll.includes(r[f.status])).length;
    if (rows.length >= 15 && openN < rows.length * 0.25) hints.push(f.name + ': only ' + openN + ' of ' + rows.length + ' records are still open; start more of them in the last two weeks');
  }
  for (const b of (f.bars || []).filter((b) => b !== f.status)) console.log('  by ' + b + ': ' + JSON.stringify(count(rows, b)));
  if (issues.size) { dataProblems += issues.size; console.log('  PROBLEMS: ' + [...issues].slice(0, 8).join('; ')); }
}
if (dataProblems) { console.error('\nFix the seed() in the spec (see PROBLEMS above), then run again. Nothing was written.'); process.exit(1); }
console.log(hints.length ? '\nSample data check: worth adjusting\n- ' + hints.join('\n- ') : '\nSample data check: OK. Build it; do not tune further.');
if (DRY) { console.log('\nDry run only: nothing was written. Run without --dry to build.'); process.exit(0); }

/* ---- build ---- */
const { call, must, HOST, ORIGIN, PROJECT } = await import('./jet.mjs');
const me = await signIn();
if (me.type !== 'admin') await halt('signed in, but this account is not a project admin (it is "' + (me.type || 'user') + '"). Building an app needs a project admin account.');
console.log(''); lap('signed in to project ' + PROJECT);
const norm = (s) => s.replace(/\r\n/g, '\n').replace(/\n+$/, '');
const list = async () => { const r = await call('getForms', {}); return r.data || r.forms || []; };
let forms = await list();
/* never write into an app this folder did not build: the list of apps built here is kept in .jet-starter-apps.json */
const MARK = path.resolve(process.cwd(), '.jet-starter-apps.json');
const built = fs.existsSync(MARK) ? JSON.parse(fs.readFileSync(MARK, 'utf8')) : [];
const mineKey = PROJECT.toLowerCase() + '/' + spec.group;
if (forms.some((f) => (f.group_name || '') === spec.group) && !built.includes(mineKey) && !MINE)
  await halt('an app named "' + spec.group + '" is already in this project and was not built from this folder. Choose another app name in the spec. (Only if it is your own app, built earlier with this kit from another folder: run the same command with --mine.) Nothing was changed.');
if (PAGES_ONLY && !forms.some((f) => (f.group_name || '') === spec.group)) await halt('the app "' + spec.group + '" does not exist yet: run the build without --pages first.');
if (!built.includes(mineKey)) { built.push(mineKey); fs.writeFileSync(MARK, JSON.stringify(built, null, 1)); }
const find = (name) => forms.find((f) => f.form_name === name && (f.group_name || '') === spec.group);
async function pool(items, n, fn) {
  let i = 0, done = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; await fn(items[k], k); if (++done % 10 === 0 && done < items.length) lap('  ' + done + ' of ' + items.length + ' written'); }
  }));
}
async function ensureFields(id, defs, label) {
  const have = ((await call('getFieldMappings', { id_form: id })).fields || []).map((f) => f.field_name);
  for (const [n, l, t, o] of defs.filter((d) => !have.includes(d[0]))) {
    const b = { id_form: id, field_name: n, field_type: t, field_label: l };
    if (o) b.dropdowndata = o.join(',');
    must(await call('createFieldMapping', b), label + ', field ' + n);
  }
  const back = ((await call('getFieldMappings', { id_form: id })).fields || []).map((f) => f.field_name);
  const missing = defs.filter((d) => !back.includes(d[0])).map((d) => d[0]);
  if (missing.length) throw new Error(label + ': these fields are missing after writing: ' + missing.join(', '));
  lap(label + ': ' + defs.length + ' fields ready');
}
const PLACEHOLDER = '<!doctype html><meta charset="utf-8"><p>Building…</p>';
const ID = {};
for (const f of spec.forms) {
  let x = find(f.name);
  if (!x) { const r = must(await call('createCustomForm', { form_name: f.name, group_name: spec.group, custom_UI: PLACEHOLDER }), 'create ' + f.name); x = { id_form: r.id_form }; lap('created ' + f.name + ' (form ' + r.id_form + ')'); }
  ID[f.key] = +x.id_form;
  if (!PAGES_ONLY) await ensureFields(ID[f.key], f.fields, f.name);
  if (f.sub) {
    let s = find(f.sub.name);
    if (!s) { const r = must(await call('createForm', { form_name: f.sub.name, group_name: spec.group, form_type: 'subform', id_form: ID[f.key] }), 'create ' + f.sub.name); s = { id_form: r.id_form }; lap('created ' + f.sub.name + ' (form ' + r.id_form + ')'); }
    ID[f.key + '.sub'] = +s.id_form;
    if (!PAGES_ONLY) await ensureFields(ID[f.key + '.sub'], f.sub.fields, f.sub.name);
  }
}
let dash = find(spec.dashboard.name);
if (!dash) { const r = must(await call('createCustomForm', { form_name: spec.dashboard.name, group_name: spec.group, custom_UI: PLACEHOLDER }), 'create dashboard'); dash = { id_form: r.id_form }; lap('created ' + spec.dashboard.name + ' (form ' + r.id_form + ')'); }
ID.dashboard = +dash.id_form;

if (!PAGES_ONLY) for (const f of spec.forms) {
  const rows = data[f.key] || [];
  if (!rows.length) continue;
  const pre = await call('getRecords', { id_form: ID[f.key], limit: 1 });
  if ((pre.data || []).length) { lap(f.name + ': already has records, sample data not added again'); continue; }
  let subN = 0;
  await pool(rows, 6, async (row) => {
    const { _sub, ...vals } = row;
    const r = must(await call('createRecord', { id_form: ID[f.key], ...vals }), 'add ' + f.one);
    for (const s of _sub || []) { must(await call('createSubformRecord', { id_form: ID[f.key], id_subform: ID[f.key + '.sub'], id_record: r.id_row || r.id_record, ...s }), 'add ' + f.sub.one); subN++; }
  });
  const back = (await call('getRecords', { id_form: ID[f.key], limit: 5000 })).data || [];
  const empty = back.filter((r) => Object.keys(r).length <= 1).length;
  if (back.length !== rows.length || empty) throw new Error(f.name + ': wrote ' + rows.length + ' but read back ' + back.length + ' (' + empty + ' without values)');
  lap(f.name + ': ' + back.length + ' ' + f.plural + (f.sub ? ' and ' + subN + ' ' + f.sub.plural : '') + ' written and read back');
}

/* ---- pages ---- */
const fd = (d) => ({ n: d[0], l: d[1], t: d[2], ...(d[3] ? { o: d[3] } : {}), ...(d[4] || {}) });
const ALL = spec.forms.map((f) => ({
  id: ID[f.key], key: f.key, name: f.name, one: f.one, plural: f.plural, link: true, fields: f.fields.map(fd),
  code: f.code, title: f.title, status: f.status, done: f.done, bad: f.bad, warn: f.warn, due: f.due, date: f.date, amount: f.amount,
  bars: f.bars || [], cols: f.cols, kpiStatus: f.kpiStatus, openLabel: f.openLabel, doneLabel: f.doneLabel,
  codePrefix: f.codePrefix, codeDigits: f.codeDigits, refs: f.refs,
  sub: f.sub ? { id: ID[f.key + '.sub'], name: f.sub.name, one: f.sub.one, plural: f.sub.plural, short: f.sub.short, fields: f.sub.fields.map(fd),
    when: f.sub.when, what: f.sub.what, who: f.sub.who, note: f.sub.note, status: f.sub.status } : null,
}));
const tpl = fs.readFileSync(path.join(HERE, 'page.html'), 'utf8').replace(/\r\n/g, '\n').replace('<!--HOST-->', HOST);
const page = (cfg) => tpl.replace('<!--TITLE-->', String(cfg.title).replace(/[<&]/g, '')).replace('<!--CFG-->', () => JSON.stringify(cfg).replace(/</g, '\\u003c'));
const PAGES = [{ id: ID.dashboard, name: spec.dashboard.name, html: page({ mode: 'dashboard', title: spec.dashboard.title || spec.group, forms: ALL }) }];
spec.forms.forEach((f, i) => PAGES.push({ id: ID[f.key], name: f.name, html: page({ mode: 'form', title: f.name, forms: ALL, focus: i }) }));
for (const p of PAGES) {
  must(await call('updateCustomForm', { id_form: p.id, custom_UI: p.html }), 'save page ' + p.name);
  const got = must(await call('getCustomForm', { id_form: p.id }), 'read back page ' + p.name).data.custom_UI;
  if (norm(got) !== norm(p.html)) throw new Error('page ' + p.name + ': what the server stored differs from what was sent');
  lap('page "' + p.name + '" saved and read back identical');
}
forms = await list();
const icons = { [spec.dashboard.name]: 'dashboard' };
for (const f of spec.forms) { icons[f.name] = f.icon || 'table_view'; if (f.sub) icons[f.sub.name] = 'history'; }
for (const x of forms.filter((x) => (x.group_name || '') === spec.group)) {
  const want = icons[x.form_name];
  if (want && x.icon !== want) await call('updateForm', { id_form: x.id_form, form_name: x.form_name, icon: want });
}

/* ---- local preview: the same pages with today's records baked in, no sign-in needed ---- */
const PV = path.resolve(process.cwd(), 'preview');
fs.mkdirSync(PV, { recursive: true });
const DATA = {};
for (const f of ALL) DATA[f.id] = f.sub ? await call('getSubformRecords', { id_form: f.id, id_subform: f.sub.id }) : ((await call('getRecords', { id_form: f.id, limit: 5000 })).data || []);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const shim = '<scr' + 'ipt>\n/* preview only: answers the page from the records baked in below; nothing is sent to JET */\n' +
  'window.project="preview";window.session_key="preview";window.__PAGES__=' + JSON.stringify(Object.fromEntries(PAGES.map((p) => [p.id, slug(p.name) + '.html']))) + ';window.__DATA__=' + JSON.stringify(DATA).replace(/</g, '\\u003c') + ';\n' +
  'window.fetch=function(u,o){var b=o&&o.body,m=b&&b.get?b.get("method"):"",f=b&&b.get?b.get("id_form"):"";var D=window.__DATA__;\n' +
  ' var ok=function(x){return Promise.resolve({json:function(){return Promise.resolve(x);}});};var skip=/^(method|project|session_key|id_form|id_row|id_subform|id_record)$/;\n' +
  ' if(m==="getSubformRecords")return ok(D[f]||[]);if(m==="getRecords")return ok({status:"success",data:D[f]||[]});\n' +
  ' if(m==="createRecord"){var n={id_row:Date.now()};b.forEach(function(v,k){if(!skip.test(k))n[k]=v;});(D[f]=D[f]||[]).push(n);return ok({status:"success",id_row:n.id_row});}\n' +
  ' if(m==="updateRecord"){var r=(D[f]||[]).filter(function(x){return String(x.id_row)===String(b.get("id_row"));})[0];if(r)b.forEach(function(v,k){if(!skip.test(k))r[k]=v;});return ok({status:"success"});}\n' +
  ' if(m==="createSubformRecord"){var p=(D[f]||[]).filter(function(x){return String(x.id_row)===String(b.get("id_record"));})[0];var s={id_row:Date.now()};b.forEach(function(v,k){if(!skip.test(k))s[k]=v;});if(p)(p.subform_records=p.subform_records||[]).push(s);return ok({status:"success"});}\n' +
  ' return ok({status:"error",message:"not available in the preview"});};\n</scr' + 'ipt>\n';
const files = PAGES.map((p) => { const file = slug(p.name) + '.html'; fs.writeFileSync(path.join(PV, file), p.html.replace('</head>', shim + '</head>'), 'utf8'); return file; });
lap('preview written: ' + files.map((f) => 'preview/' + f).join(', '));

console.log('\nDONE in ' + ((Date.now() - T0) / 1000).toFixed(0) + ' s.');
console.log('App "' + spec.group + '": ' + spec.forms.map((f) => f.name + ' (form ' + ID[f.key] + ')' + (f.sub ? ' + ' + f.sub.name + ' (form ' + ID[f.key + '.sub'] + ')' : '')).join(', ') + ', ' + spec.dashboard.name + ' (form ' + ID.dashboard + ')');
console.log('Open it: ' + ORIGIN + '/JET7/#/app/' + ID.dashboard + '   (sign in to project ' + PROJECT + ')');
