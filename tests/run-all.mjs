import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const testSuites = [
  { name: 'Phase 2: Auth & RBAC', file: 'auth.test.mjs' },
  { name: 'Phase 3: Merchant Onboarding & WA Setup', file: 'phase3.test.mjs' },
  { name: 'Phase 4: Catalog & Product Management', file: 'phase4.test.mjs' },
  { name: 'Phase 5: Customer Profile & Address', file: 'phase5.test.mjs' },
  { name: 'Phase 6: Marketplace Discovery & 3-Tier Ranking', file: 'phase6.test.mjs' },
  { name: 'Phase 7: Cart Conflict & Snapshot Integrity', file: 'phase7.test.mjs' },
  { name: 'Phase 8: WhatsApp Ordering Engine & Template', file: 'phase8.test.mjs' },
  { name: 'Phase 9: Admin Moderation & Security', file: 'phase9.test.mjs' },
  { name: 'Phase 10: Comprehensive E2E Journeys (A-G)', file: 'e2e-journeys.test.mjs' },
];

console.log('================================================================');
console.log('🧪 RUNNING ALL SHAFOOD MVP TEST SUITES (PHASES 2 - 10)');
console.log('================================================================\n');

let totalPassed = 0;
let totalFailed = 0;
const startTime = Date.now();

for (const suite of testSuites) {
  const filePath = path.join(__dirname, suite.file);
  console.log(`▶ Executing: [${suite.name}] (${suite.file})`);

  const result = spawnSync(process.execPath, [filePath], {
    stdio: 'inherit',
    encoding: 'utf-8',
  });

  if (result.status === 0) {
    totalPassed++;
    console.log(`✅ [${suite.name}] PASSED\n`);
  } else {
    totalFailed++;
    console.error(`❌ [${suite.name}] FAILED with exit code ${result.status}\n`);
    process.exit(1);
  }
}

const duration = ((Date.now() - startTime) / 1000).toFixed(2);
console.log('================================================================');
console.log(`🏁 TEST EXECUTION SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED (${duration}s)`);
console.log('🌟 ALL TEST SUITES PASSED FLAWLESSLY!');
console.log('================================================================\n');
