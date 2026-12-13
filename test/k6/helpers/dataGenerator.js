import exec from 'k6/execution';

/**
 * Gera um e-mail único combinando timestamp + VU + iteração.
 * Garante que nunca haverá duplicidade entre execuções.
 */
export function gerarEmailUnico() {
  const timestamp = Date.now();
  const vuId = exec.vu.idInTest;
  const iteracao = exec.vu.iterationInInstance;
  return `user_${timestamp}_${vuId}_${iteracao}@teste.com`;
}

/**
 * Gera um nome de produto único (para cadastros que não aceitam repetição).
 */
export function gerarNomeProdutoUnico() {
  const timestamp = Date.now();
  const vuId = exec.vu.idInTest;
  const iteracao = exec.vu.iterationInInstance;
  return `Produto_${timestamp}_${vuId}_${iteracao}`;
}