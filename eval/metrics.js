// Metricas por tipo de caso.
// Deterministico: match por termos obrigatorios (mustInclude).
// Aberto: delegado ao juiz (ver judge.js).

export function scoreDeterministic(answer, expected) {
  const a = answer.toLowerCase();
  const missing = (expected.mustInclude ?? []).filter(
    (term) => !a.includes(term.toLowerCase()),
  );
  return {
    pass: missing.length === 0,
    score: missing.length === 0 ? 1 : 0,
    reason: missing.length === 0 ? 'Todos os termos obrigatorios presentes.' : `Faltou: ${missing.join(', ')}.`,
  };
}

// Agrega resultados em metricas de topo.
export function aggregate(results) {
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  return {
    total,
    passed,
    failed: total - passed,
    accuracy: total ? +(passed / total).toFixed(4) : 0,
  };
}

// Compara com o baseline e detecta regressao caso a caso.
export function detectRegression(results, baseline) {
  const baseById = new Map((baseline?.results ?? []).map((r) => [r.id, r]));
  const regressed = results.filter((r) => {
    const before = baseById.get(r.id);
    return before && before.pass && !r.pass;
  });
  const rate = results.length ? +(regressed.length / results.length).toFixed(4) : 0;
  return { regressed: regressed.map((r) => r.id), rate };
}
