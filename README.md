# bot-eval-harness

Harness minimo de avaliacao continua para bots de atendimento com IA. Sai do eval manual e subjetivo e chega no automatico sem infra pesada: dataset versionado de casos, metricas por tipo de caso, um LLM como juiz para respostas abertas e um gate de regressao para rodar no CI.

Este repositorio acompanha o artigo [Avaliacao continua de bots: do eval manual ao automatico](https://joaovictorsouza.dev/blog/avaliacao-continua-bots-eval-automatico).

## Ideia

- **Dataset versionado** (`eval/dataset.js`): cada caso tem id estavel, categoria e criterio. Casos deterministicos usam `expected`; casos abertos usam `rubric`. Todo bug de producao vira caso novo antes de ser corrigido.
- **Metricas por tipo** (`eval/metrics.js`): match por termos obrigatorios para deterministico; nota do juiz para aberto. Agrega accuracy e detecta regressao caso a caso contra um baseline.
- **LLM como juiz** (`eval/judge.js`): aplica a rubrica com saida estruturada. Sem `ANTHROPIC_API_KEY`, cai num juiz heuristico offline para o harness rodar sem segredo. Em producao, valide o juiz contra um conjunto rotulado a mao (concordancia alvo >= 85%).
- **Gate de regressao** (`eval/run.js --gate`): roda o dataset inteiro, compara com o baseline e falha o processo se a regressao passar do limite. E o passo que voce pluga no CI.

## Como rodar

```bash
npm run eval          # roda o eval e imprime o relatorio
npm run eval:gate     # roda e falha (exit 1) se houver regressao acima do limite
```

O primeiro run sem `eval/baseline.json` salva o resultado atual como baseline. Os runs seguintes comparam contra ele.

Opcional: com uma chave da Anthropic, o juiz vira LLM de verdade.

```bash
export ANTHROPIC_API_KEY=sk-...
npm run eval
```

## Estrutura

```
eval/
  dataset.js   casos de avaliacao (versionados)
  bot.js       bot fake; troque pela chamada real ao seu bot
  judge.js     juiz LLM com fallback offline
  metrics.js   scoring deterministico, agregacao e deteccao de regressao
  run.js       runner + gate de CI
```

## No CI

Rode `npm run eval:gate` num passo do pipeline a cada PR. Se algum caso critico regredir ou a taxa de regressao passar do limite, o passo falha e bloqueia o merge. Publique `eval/report.json` como artefato ou comentario no PR para a decisao ser informada.

## Licenca

MIT. Ver [LICENSE](LICENSE).
