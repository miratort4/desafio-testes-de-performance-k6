import { gerarEmailUnico, gerarNomeProdutoUnico } from '../helpers/dataGenerator.js';

export const options = {
  vus: 3,
  iterations: 6,
};

export default function () {
  const email = gerarEmailUnico();
  const produto = gerarNomeProdutoUnico();
  console.log(`VU ${__VU} | Email: ${email} | Produto: ${produto}`);
}