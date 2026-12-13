# Evidências de Problemas de Performance

Documento com evidências dos 2 endpoints da **E-commerce Performance Lab API** que violam o SLO definido no trabalho.

**SLO de referência:**
- Latência média das requests: **≤ 400 ms**
- Taxa de erros da aplicação: **≤ 1%**

---

## Endpoint 1: `POST /orders` — Erro 503 sob carga

### O que foi testado
Requisição autenticada para criação de pedido, executada dentro do fluxo `criarPedido` do teste principal.

### Request realizada
```http
POST http://localhost:3000/orders
Authorization: Bearer <token>
```

### Código do teste (`test/k6/tests/ecommerce.test.js`)
```javascript
function criarPedido(token) {
  return group('Criar pedido', () => {
    const inicio = Date.now();
    const res = http.post(`${BASE_URL}/orders`, null, headersComToken(token));
    const duracao = Date.now() - inicio;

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
```

### Evidência — log do terminal
```
[PEDIDO FALHOU] status=503 body={"error":"Falha temporária ao processar a solicitação"}
[PEDIDO FALHOU] status=503 body={"error":"Falha temporária ao processar a solicitação"}
[PEDIDO FALHOU] status=503 body={"error":"Falha temporária ao processar a solicitação"}
...
(10 ocorrências capturadas — limite de log configurado)
```

### Evidência — resumo do K6
```
█ THRESHOLDS

    checkout_success_rate
    ✗ 'rate>0.90' rate=41.89%

    http_req_failed
    ✗ 'rate<0.10' rate=11.34%

    orders_created_total
    ✓ 'count>0' count=31

█ CHECKS

    ✗ pedido: status 200/201
      ↳  41% — ✓ 31 / ✗ 43
```

### Análise
- **59% das chamadas** de `POST /orders` retornaram **HTTP 503** com a mensagem `"Falha temporária ao processar a solicitação"`.
- A taxa de sucesso do checkout (`checkout_success_rate`) ficou em **41.89%**, muito abaixo do esperado.
- A taxa global de erros HTTP (`http_req_failed`) ficou em **11.34%**, sendo **totalmente originada por este endpoint** — todos os outros endpoints (`/products`, `/search/products`, `/cart/items`, `/auth/*`) apresentaram 100% de sucesso.
- **Conclusão:** O endpoint `POST /orders` falha sob concorrência, violando o SLO de ≤ 1% de erros.

### Evidência visual
- Dashboard principal: [`dashboard-ecommerce.html`](dashboard-ecommerce.html)
- Seção `Checks` → `pedido: status 200/201` com 41% de sucesso.

---

## Endpoint 2: `GET /search/products` — Latência alta

### O que foi testado
Requisição de busca de produtos executada sob carga agressiva no teste de bônus.

### Request realizada
```http
GET http://localhost:3000/search/products?q=Notebook&page=1&limit=20
```

### Código do teste (`test/k6/tests/bonus.test.js`)
```javascript
export default function () {
  const url = ENDPOINT === 'products'
    ? `${BASE_URL}/products?page=1&limit=20`
    : `${BASE_URL}/search/products?q=Notebook&page=1&limit=20`;

  const res = http.get(url);
  check(res, { [`${ENDPOINT}: status 200`]: (r) => r.status === 200 });
}
```

### Carga aplicada
- Executor: `ramping-arrival-rate` (modelo aberto)
- Ramp-up: 10 → 200 iterações/s em 20s
- Platô: 200 iterações/s por 30s
- Ramp-down: 200 → 0 em 20s
- `preAllocatedVUs: 100`, `maxVUs: 300`

### Evidência — resumo do K6
```
█ THRESHOLDS

    http_req_duration
    ✗ 'avg<400' avg=1.91s

    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
```

### Análise
- A latência média observada foi de **1.91 segundos** — **4,7x acima** do SLO de 400ms.
- Nenhum erro HTTP (0% de falhas): o endpoint está **funcional, porém lento**.
- **Conclusão:** O endpoint `GET /search/products` viola o SLO de latência média (≤ 400ms).

### Evidência visual
- Dashboard do bônus: [`bonus-search.html`](bonus-search.html)
- Métrica `http_req_duration` com `avg` próxima de 2s no gráfico.

---