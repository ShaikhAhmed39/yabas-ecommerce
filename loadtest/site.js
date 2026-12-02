// Load test for the public pages only (served by Cloudflare). It never calls the database, payments or sign-in.
// Run from GitHub: Actions > "Load test (public pages)" > Run workflow.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const codes = {};
const blocked = new Counter('cloudflare_blocked');

const SITE = __ENV.SITE || 'https://yabasjewellers.com';
const MAX = Number(__ENV.MAX_VUS || 300);

export const options = {
  scenarios: {
    ramp: {
      executor: 'ramping-vus',
      stages: [
        { duration: '30s', target: Math.round(MAX * 0.1) },
        { duration: '45s', target: Math.round(MAX * 0.3) },
        { duration: '45s', target: Math.round(MAX * 0.6) },
        { duration: '60s', target: MAX },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<2000'],
  },
};

export function setup() {
  const r = http.get(`${SITE}/catalog.json`);
  console.log(`First request: catalog.json answered ${r.status}${r.headers['Cf-Mitigated'] ? ' (Cloudflare challenge: ' + r.headers['Cf-Mitigated'] + ')' : ''}`);
  let slugs = [];
  try { slugs = JSON.parse(r.body).map((p) => p.slug).filter(Boolean); } catch (e) { /* no catalogue */ }
  return { slugs };
}

export default function (data) {
  // one visitor: home, the shop, the product list file, then one or two product pages, with human pauses
  const pages = [`${SITE}/`, `${SITE}/shop`, `${SITE}/catalog.json`];
  for (let i = 0; i < 2 && data.slugs.length; i++) pages.push(`${SITE}/products/${data.slugs[Math.floor(Math.random() * data.slugs.length)]}`);
  for (const url of pages) {
    const res = http.get(url, { tags: { page: url.replace(SITE, '') || '/' } });
    check(res, { 'status 200': (x) => x.status === 200 });
    codes[res.status] = (codes[res.status] || 0) + 1;
    if (res.headers['Cf-Mitigated']) blocked.add(1);
    if (res.status !== 200 && !codes['logged' + res.status]) { codes['logged' + res.status] = 1; console.log(`Answer ${res.status} for ${url} (server: ${res.headers['Server']}, cf-mitigated: ${res.headers['Cf-Mitigated'] || 'none'})`); }
    sleep(1 + Math.random() * 2);
  }
}

export function handleSummary(d) {
  const m = d.metrics, v = (k, s) => (m[k] && m[k].values[s] !== undefined ? m[k].values[s] : 0);
  const out = [
    '==== LOAD TEST RESULT ====',
    `Peak simultaneous visitors: ${MAX}`,
    `Requests sent: ${v('http_reqs', 'count')}  (${v('http_reqs', 'rate').toFixed(1)} per second)`,
    `Failed requests: ${(v('http_req_failed', 'rate') * 100).toFixed(2)}%`,
    `Page speed  median: ${v('http_req_duration', 'med').toFixed(0)} ms   95%: ${v('http_req_duration', 'p(95)').toFixed(0)} ms   slowest: ${v('http_req_duration', 'max').toFixed(0)} ms`,
    `Blocked by Cloudflare challenge: ${v('cloudflare_blocked', 'count')} requests`,
    `Checks passed: ${(v('checks', 'rate') * 100).toFixed(2)}%`,
  ].join('\n');
  return { stdout: out + '\n' };
}
