// Runner do harness de avaliacao continua.
//   node eval/run.js          -> roda o eval e imprime o relatorio.
//   node eval/run.js --gate   -> alem disso, falha (exit 1) se houver regressao
//                                acima do limite. Use este no CI.
//
// O baseline vive em eval/baseline.json (versionado). O gate compara o run
// atual com ele caso a caso, nao so a media agregada.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { dataset } from './dataset.js';
import { runBot } from './bot.js';
import { judge } from './judge.js';
import { scoreDeterministic, aggregate, detectRegression } from './metrics.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASELINE_PATH = join(__dirname, 'baseline.json');
const REGRESSION_LIMIT = 0.02; // 2% de regressao tolerada

async function evaluateCase(testCase) {
  const answer = await runBot(testCase);
  let result;
  if (testCase.type === 'deterministic') {
    result = scoreDeterministic(answer, testCase.expected);
  } else {
    result = await judge({ input: testCase.input, answer, rubric: testCase.rubric });
  }
  return { id: testCase.id, category: testCase.category, type: testCase.type, ...result };
}

async function main() {
  const gate = process.argv.includes('--gate');
  const results = [];
  for (const testCase of dataset) {
    results.push(await evaluateCase(testCase));
  }

  const summary = aggregate(results);
  const baseline = existsSync(BASELINE_PATH)
    ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
    : null;
  const regression = detectRegression(results, baseline);

  const report = { summary, regression, results };
  writeFileSync(join(__dirname, 'report.json'), JSON.stringify(report, null, 2));

  console.log('== Relatorio de avaliacao ==');
  console.log(`Casos: ${summary.total} | Passaram: ${summary.passed} | Falharam: ${summary.failed}`);
  console.log(`Accuracy: ${(summary.accuracy * 100).toFixed(1)}%`);
  console.log(`Regressao: ${(regression.rate * 100).toFixed(1)}% ${regression.regressed.length ? `(${regression.regressed.join(', ')})` : ''}`);
  for (const r of results) {
    console.log(`  [${r.pass ? 'PASS' : 'FAIL'}] ${r.id} (${r.type}) - ${r.reason}`);
  }

  if (!baseline) {
    console.log('\nSem baseline: salvando o run atual como baseline.json.');
    writeFileSync(BASELINE_PATH, JSON.stringify(report, null, 2));
  }

  if (gate && regression.rate > REGRESSION_LIMIT) {
    console.error(`\nGATE REPROVADO: regressao ${(regression.rate * 100).toFixed(1)}% acima do limite de ${(REGRESSION_LIMIT * 100).toFixed(1)}%.`);
    process.exit(1);
  }

  console.log('\nGate OK.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
