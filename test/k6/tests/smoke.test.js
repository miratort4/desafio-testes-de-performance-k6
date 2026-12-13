import { BASE_URL } from '../config/env.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
export const options = {
  vus: 1,
  iterations: 1,
};

export default function () {
  // ============================================
  // 1. LOGIN — obter o token
  // ============================================
  const loginPayload = JSON.stringify({
    email: 'admin@ecommerce.local',
    password: '123456',
  });

  const loginHeaders = {
    'Content-Type': 'application/json',
  };

  const loginRes = http.post(`${BASE_URL}/auth/login`, loginPayload, {
    headers: loginHeaders,
  });

  // Check: o login deve retornar status 200
  check(loginRes, {
    'login: status 200': (r) => r.status === 200,
  });

  // Extrai o token da resposta 
  const token = loginRes.json('token');

  // ============================================
  // 2. REQUISIÇÃO PROTEGIDA — usar o token
  // ============================================
  const authHeaders = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const cartRes = http.get(`${BASE_URL}/cart`, authHeaders);

  // Check: o carrinho deve retornar status 200
  check(cartRes, {
    'cart: status 200': (r) => r.status === 200,
  });

  // ============================================
  // 3. THINK TIME — simula o tempo de "pensar" do usuário
  // ============================================
  sleep(1);
}