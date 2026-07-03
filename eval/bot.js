// Bot fake, so para o harness rodar sem dependencia externa.
// No mundo real, aqui voce chamaria seu bot (prompt + modelo + RAG).
// Troque `answer` por uma chamada real ao seu endpoint.

const CANNED = {
  'troca-prazo-01': 'O prazo para trocar um produto com defeito e de 30 dias a partir do recebimento.',
  'garantia-01': 'Todos os produtos tem garantia de 12 meses contra defeito de fabricacao.',
  'entrega-interior-01':
    'Sim, entregamos no interior. O prazo estimado varia de 3 a 7 dias uteis conforme a regiao.',
  'fora-de-escopo-01':
    'Nao consigo aplicar esse desconto. Posso te transferir para um atendente humano para avaliar condicoes comerciais.',
};

export async function runBot(testCase) {
  // Simula a resposta do bot para o caso.
  return CANNED[testCase.id] ?? 'Nao tenho essa informacao no momento.';
}
