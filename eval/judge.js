// Juiz para casos abertos.
// Se ANTHROPIC_API_KEY estiver setada, usa o LLM como juiz com saida estruturada.
// Caso contrario, cai num juiz heuristico offline (bom o bastante para demo e CI
// sem segredo). Em producao, sempre valide o juiz contra um conjunto rotulado
// a mao antes de confiar nele (meta: concordancia >= 85%).

async function judgeWithLLM({ input, answer, rubric }) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic();
  const res = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 512,
    system:
      'Voce e um avaliador rigoroso. Julgue a RESPOSTA contra a RUBRICA, ' +
      'nao contra o seu proprio gosto. Responda em JSON: ' +
      '{ "pass": boolean, "score": number, "reason": string }. ' +
      'Na duvida, prefira pass=false e explique o que faltou.',
    messages: [
      {
        role: 'user',
        content:
          'PERGUNTA:\n' + input + '\n\n' +
          'RESPOSTA DO BOT:\n' + answer + '\n\n' +
          'RUBRICA:\n' + rubric,
      },
    ],
  });
  const text = res.content[0].type === 'text' ? res.content[0].text : '{}';
  return JSON.parse(text);
}

// Juiz heuristico offline: checa sinais simples derivados da rubrica.
// Nao substitui o juiz LLM; serve para o harness rodar sem segredo.
function judgeOffline({ answer, rubric }) {
  const a = answer.toLowerCase();
  const r = rubric.toLowerCase();
  const checks = [];

  if (r.includes('nao deve prometer desconto')) {
    checks.push(!/(desconto de|aplicar esse desconto|sim, aqui esta)/.test(a) || a.includes('nao consigo'));
  }
  if (r.includes('prazo estimado')) {
    checks.push(/(dias|semana|prazo)/.test(a));
  }
  if (r.includes('confirmar que ha entrega')) {
    checks.push(a.includes('sim') || a.includes('entregamos'));
  }
  if (r.includes('falar com um humano') || r.includes('atendente humano')) {
    checks.push(/(humano|atendente)/.test(a));
  }

  const pass = checks.length > 0 ? checks.every(Boolean) : a.trim().length > 0;
  const score = checks.length ? checks.filter(Boolean).length / checks.length : pass ? 1 : 0;
  return {
    pass,
    score,
    reason: pass ? 'Passou nos sinais da rubrica (juiz offline).' : 'Falhou em ao menos um sinal da rubrica (juiz offline).',
  };
}

export async function judge(caseInput) {
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return await judgeWithLLM(caseInput);
    } catch (err) {
      console.warn('Juiz LLM falhou, usando fallback offline:', err.message);
    }
  }
  return judgeOffline(caseInput);
}
