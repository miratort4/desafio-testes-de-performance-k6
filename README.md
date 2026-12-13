# Desafio de Testes de Performance com K6 — API de eCommerce

Projeto de testes de carga com K6 aplicado ao E-commerce Performance Lab API, cobrindo os 13 conceitos exigidos no enunciado e identificando 2 endpoints com problemas de performance.

## Como executar

### Pré-requisitos
- Node.js 18+
- K6 instalado

### 1. Subir a API
Em um terminal, a partir da raiz do projeto:

```bash
    cd ecommerce_performance_lab_api
    npm install
    npm start
```

A API fica disponível em http://localhost:3000.

### 2. Rodar o teste principal (com dashboard HTML)
Em outro terminal, a partir da raiz do projeto:

```bash
    K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=dashboard-ecommerce.html k6 run test/k6/tests/ecommerce.test.js
```

### 3. Rodar o teste de bônus (endpoint GET /search/products)

```bash
    K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=bonus-search.html k6 run --env ENDPOINT=search test/k6/tests/bonus.test.js
```

### Variáveis de ambiente suportadas
| Variável   | Padrão                  | Descrição                                      |
|------------|-------------------------|------------------------------------------------|
| BASE_URL   | http://localhost:3000   | URL base da API                                |
| ENDPOINT   | search                  | Endpoint do teste de bônus (products ou search)|

Exemplo:

```bash
    k6 run --env BASE_URL=http://localhost:3000 test/k6/tests/ecommerce.test.js
```

## Estrutura do projeto

    desafio-testes-de-performance-k6/
    ├── ecommerce_performance_lab_api/   # API sob teste
    ├── test/k6/
    │   ├── config/
    │   │   ├── env.js                   # Variáveis de ambiente
    │   │   └── scenarios.js             # Cenários (modelo fechado e aberto)
    │   ├── data/
    │   │   └── users.json               # Massa de dados (SharedArray)
    │   ├── helpers/
    │   │   ├── dataGenerator.js         # Geração dinâmica de dados
    │   │   └── metrics.js               # Métricas customizadas
    │   └── tests/
    │       ├── smoke.test.js            # Teste inicial
    │       ├── ecommerce.test.js        # Teste principal
    │       └── bonus.test.js            # Teste de bônus
    ├── dashboard-ecommerce.html         # Dashboard principal
    ├── bonus-search.html                # Dashboard do bônus
    ├── EVIDENCIAS.md                    # Documento de evidências
    └── README.md

## Onde cada conceito foi aplicado

| Conceito | Arquivo / Aplicação |
|---|---|
| Ramp-up e Ramp-down (stages) | config/scenarios.js — blocos stages com ramp-up, platô e ramp-down nos dois cenários |
| Think Time (sleep) | tests/ecommerce.test.js — chamadas sleep(1) entre ações e ao fim de cada iteração |
| Checks | tests/ecommerce.test.js — validações check() em cadastro, login, produtos, carrinho, pedido e busca |
| Thresholds | tests/ecommerce.test.js — bloco options.thresholds com limites para http_req_duration, http_req_failed, checkout_duration, checkout_success_rate e orders_created_total |
| Geração dinâmica de dados | helpers/dataGenerator.js — gerarEmailUnico() combina Date.now() + exec.vu.idInTest + exec.vu.iterationInInstance |
| Reaproveitamento de dados (token) | tests/ecommerce.test.js — token retornado no setup via login é reutilizado como Bearer nas requests de carrinho e pedido |
| Variáveis de ambiente | config/env.js — lê __ENV.BASE_URL com fallback para http://localhost:3000 |
| Shared Array (Data Driven) | tests/ecommerce.test.js — data/users.json carregado com SharedArray e usado na função adicionarAoCarrinho |
| Função setup | tests/ecommerce.test.js — export function setup() cadastra usuário único e faz login antes dos cenários, retornando o token |
| Métricas customizadas | helpers/metrics.js — Trend (checkout_duration), Rate (checkout_success_rate) e Counter (orders_created_total) |
| Modelo fechado (VUs) | config/scenarios.js — cenário fechado usando executor ramping-vus |
| Modelo aberto (throughput) | config/scenarios.js — cenário aberto usando executor ramping-arrival-rate |
| Modularização | Separação em config/, data/, helpers/ e tests/; cenários, dados, métricas e env em módulos independentes |

## Bônus: endpoints com problema identificados

Detalhes completos em EVIDENCIAS.md.

| Endpoint | Problema | Métrica observada | SLO | Status |
|---|---|---|---|---|
| POST /orders | Erro 503 sob carga | checkout_success_rate = 41.89% (59% de falha) | ≤ 1% erro | ❌ Violou |
| GET /search/products | Latência alta | http_req_duration avg = 1.91s | ≤ 400ms | ❌ Violou (4,7x) |