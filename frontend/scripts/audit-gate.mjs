// Fails CI on any high or critical advisory in production dependencies, except those listed in
// audit-allowlist.json with an unexpired date (review D: audits used to warn only).
// Usage: npm audit --omit=dev --json | node scripts/audit-gate.mjs
import { readFileSync } from 'node:fs';

const report = JSON.parse(readFileSync(0, 'utf8') || '{}');
const allow = JSON.parse(readFileSync(new URL('../audit-allowlist.json', import.meta.url), 'utf8')).advisories;
const today = new Date().toISOString().slice(0, 10);
const accepted = new Map(allow.filter((a) => a.expires >= today).map((a) => [a.id, a]));
const expired = allow.filter((a) => a.expires < today);

const blocking = [];
for (const [name, vuln] of Object.entries(report.vulnerabilities ?? {})) {
  for (const via of vuln.via) {
    if (typeof via !== 'object' || !['high', 'critical'].includes(via.severity)) continue;
    const id = via.url?.split('/').pop();
    if (!accepted.has(id)) blocking.push(`${name} ${via.severity} ${id}: ${via.title}`);
  }
}
for (const a of expired) console.log(`::error::audit allowlist entry ${a.id} (${a.package}) expired on ${a.expires}`);
for (const line of blocking) console.log(`::error::${line}`);
console.log(`${blocking.length} blocking advisories; ${accepted.size} accepted in audit-allowlist.json`);
process.exit(blocking.length || expired.length ? 1 : 0);
