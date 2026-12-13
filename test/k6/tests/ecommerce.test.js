import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import { BASE_URL } from '../config/env.js';
import { scenarios } from '../config/scenarios.js';
import { gerarEmailUnico } from '../helpers/dataGenerator.js';
import { checkoutDuration, checkoutSuccessRate, ordersCreated } from '../helpers/metrics.js';

// Shared Array (Data Driven)
const usersData = new SharedArray('users', function () {
  return JSON.parse(open('../data/users.json'));
});

// ---------------------------------------------
// OPTIONS: cenários + thresholds
// ---------------------------------------------
export const options = {
  scenarios,
  thresholds: {
    // Métricas padrão do K6
    http_req_duration: ['p(95)<1500'],   // 95% das requisições < 1.5s
    http_req_failed: ['rate<0.10'],      // menos de 10% de erros

    // Métricas customizadas
    checkout_duration: ['p(95)<1000'],
    checkout_success_rate: ['rate>0.90'],
    orders_created_total: ['count>0'],
  },
};

// ---------------------------------------------
// SETUP: cadastra usuário e faz login (1x)
// ---------------------------------------------
export function setup() {
  const email = gerarEmailUnico();
  const payload = JSON.stringify({
    name: 'Usuário Performance Test',
    email: email,
    password: 'senha123',
  });

  const registerRes = http.post(`${BASE_URL}/auth/register`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(registerRes, { 'setup register: status 201': (r) => r.status === 201 });

  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({ email: email, password: 'senha123' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(loginRes, { 'setup login: status 200': (r) => r.status === 200 });

  return {
    token: loginRes.json('token'),
    email: email,
  };
}

// ---------------------------------------------
// HELPERS INTERNOS
// ---------------------------------------------
function headersComToken(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
}

function listarProdutos(token) {
  return group('Listar produtos', () => {
    const res = http.get(`${BASE_URL}/products?page=1&limit=10`, headersComToken(token));
    check(res, { 'produtos: status 200': (r) => r.status === 200 });
    return res.json('items') || [];
  });
}

function adicionarAoCarrinho(token, produtos) {
  return group('Adicionar ao carrinho', () => {
    if (!produtos.length) return null;
    // Usa dados do Shared Array (Data Driven) para escolher quantidade
    const modelo = usersData[Math.floor(Math.random() * usersData.length)];
    const product = produtos[Math.floor(Math.random() * produtos.length)];

    const payload = JSON.stringify({
      productId: product.id,
      quantity: 1,
    });

    const res = http.post(`${BASE_URL}/cart/items`, payload, headersComToken(token));
    check(res, { 'carrinho: status 200/201': (r) => r.status === 200 || r.status === 201 });
    return res;
  });
}

// Contador global para limitar logs
let falhasPedidoLogadas = 0;
const MAX_LOGS_PEDIDO = 10;

function criarPedido(token) {
  return group('Criar pedido', () => {
    const inicio = Date.now();
    const res = http.post(`${BASE_URL}/orders`, null, headersComToken(token));
    const duracao = Date.now() - inicio;

    // Limitação de logs: só mostra as 10 primeiras falhas (evidência do bug 503)
    if (res.status !== 200 && res.status !== 201 && falhasPedidoLogadas < MAX_LOGS_PEDIDO) {
      console.log(`[PEDIDO FALHOU] status=${res.status} body=${res.body}`);
      falhasPedidoLogadas++;
    }

    checkoutDuration.add(duracao);
    const sucesso = res.status === 200 || res.status === 201;
    checkoutSuccessRate.add(sucesso);
    if (sucesso) ordersCreated.add(1);
    check(res, { 'pedido: status 200/201': () => sucesso });
    sleep(1);
    return res;
  });
}

// ---------------------------------------------
// FLUXO 1: usado pelo cenário FECHADO
// ---------------------------------------------
export function fluxoFechado(data) {
  const produtos = listarProdutos(data.token);
  adicionarAoCarrinho(data.token, produtos);
  criarPedido(data.token);
  sleep(1); // Think Time entre iterações
}

// ---------------------------------------------
// FLUXO 2: usado pelo cenário ABERTO
// ---------------------------------------------
export function fluxoAberto(data) {
  group('Catálogo (modelo aberto)', () => {
    const res = http.get(`${BASE_URL}/search/products?q=notebook`);
    check(res, { 'busca: status 200': (r) => r.status === 200 });
  });
  sleep(1); // Think Time
}