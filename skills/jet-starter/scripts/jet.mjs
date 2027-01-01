/* JET Starter: sign-in and call helper. Reads .env from the folder you run it in. Never prints a secret. */
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  const p = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(p)) throw new Error('No .env file in ' + process.cwd() + '. Create it first (see JET Starter, step "Connect").');
  const out = {};
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_0-9]+)\s*=(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^\s+/, '').replace(/\s+$/, '');
  }
  for (const k of ['JET_HOST', 'JET_PROJECT', 'JET_USERNAME', 'JET_PASSWORD'])
    if (!out[k]) throw new Error('.env has no value for ' + k + '. Open .env, fill it in, save, and run again.');
  /* accept the address however it was copied: with /JET7/, with a #/... tail, or the bare server name */
  let u;
  try { u = new URL(/^https?:\/\//i.test(out.JET_HOST) ? out.JET_HOST : 'https://' + out.JET_HOST); }
  catch { throw new Error('JET_HOST in .env is not an address. It should look like https://yourserver.example/JET'); }
  if (u.protocol !== 'https:') throw new Error('JET_HOST must start with https://');
  const m = u.pathname.match(/^(.*?)\/JET(7)?(\/|$)/i);
  out.JET_HOST = u.origin + (m ? m[1] : '') + '/JET';
  return out;
}
const ENV = loadEnv();
export const HOST = ENV.JET_HOST;
export const PROJECT = ENV.JET_PROJECT;
export const ORIGIN = new URL(HOST).origin;
const API = HOST + '/api_v3/api.php';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function send(build, label) {
  let last;
  for (let i = 1; i <= 4; i++) {
    try {
      const res = await fetch(API, { method: 'POST', body: build(), signal: AbortSignal.timeout(60000) });
      const text = await res.text();
      try { return JSON.parse(text); }
      catch { throw Object.assign(new Error(label + ': the server answered something that is not JSON (HTTP ' + res.status + '). Check JET_HOST in .env.'), { final: true }); }
    } catch (e) { last = e; if (e.final) break; await wait(800 * i); }
  }
  if (last && last.final) throw last;
  throw new Error(label + ': could not reach ' + HOST + ' (' + ((last && last.cause && last.cause.code) || (last && last.message) || 'network') + '). Check the address and your connection.');
}

let KEY = null;
export let USER = null;
export async function auth() {
  const j = await send(() => {
    const fd = new FormData();
    fd.append('method', 'authenticate'); fd.append('project', PROJECT);
    fd.append('username', ENV.JET_USERNAME); fd.append('password', ENV.JET_PASSWORD);
    return fd;
  }, 'sign-in');
  if (j.status !== 'success' || !j.session_key)
    throw new Error('Sign-in refused: ' + (j.message || 'check project, username and password in .env') + ' (the username is case-sensitive)');
  KEY = j.session_key; USER = j;
  return j;
}
export async function call(method, fields = {}) {
  return send(() => {
    const fd = new FormData();
    fd.append('method', method); fd.append('project', PROJECT); fd.append('session_key', KEY);
    for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null) fd.append(k, v instanceof Blob ? v : String(v));
    return fd;
  }, method);
}
export function must(j, what) {
  if (!j || j.status !== 'success') throw new Error(what + ' failed: ' + ((j && (j.message || j.error)) || JSON.stringify(j).slice(0, 300)));
  return j;
}
