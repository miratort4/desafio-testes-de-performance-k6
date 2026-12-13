// ---------------------------------------------
// CENÁRIO 1: MODELO FECHADO (baseado em VUs)
// Ramp-up → platô → ramp-down
// ---------------------------------------------
const cenarioFechado = {
  executor: 'ramping-vus',
  startVUs: 0,
  stages: [
    { duration: '10s', target: 5 },   // ramp-up: 0 → 5 VUs em 10s
    { duration: '20s', target: 5 },   // platô: mantém 5 VUs por 20s
    { duration: '10s', target: 0 },   // ramp-down: 5 → 0 VUs em 10s
  ],
  gracefulRampDown: '5s',
};

// ---------------------------------------------
// CENÁRIO 2: MODELO ABERTO (baseado em throughput)
// Taxa de chegada de iterações por segundo
// ---------------------------------------------
const cenarioAberto = {
  executor: 'ramping-arrival-rate',
  startRate: 1,
  timeUnit: '1s',
  preAllocatedVUs: 10,
  maxVUs: 50,
  stages: [
    { duration: '10s', target: 5 },   // ramp-up: 1 → 5 iterações/s
    { duration: '20s', target: 5 },   // platô: 5 iterações/s
    { duration: '10s', target: 0 },   // ramp-down: 5 → 0
  ],
};

// ---------------------------------------------
// EXPORTAÇÃO
// ---------------------------------------------
export const scenarios = {
  fechado: { ...cenarioFechado, exec: 'fluxoFechado' },
  aberto: { ...cenarioAberto, exec: 'fluxoAberto' },
};