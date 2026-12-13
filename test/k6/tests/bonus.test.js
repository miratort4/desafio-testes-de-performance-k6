import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/env.js';

const ENDPOINT = __ENV.ENDPOINT || 'search';

export const options = {
  scenarios: {
    bonus: {
      executor: 'ramping-arrival-rate',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 300,
      stages: [
        { duration: '20s', target: 200 },   // ramp-up agressivo
        { duration: '30s', target: 200 },   // platô alto
        { duration: '20s', target: 0 },     // ramp-down
      ],
    },
  },
  thresholds: {
    http_req_duration: ['avg<400'],   // SLO: média < 400ms
    http_req_failed: ['rate<0.01'],   // SLO: < 1% de erro
  },
};

export default function () {
  const url = ENDPOINT === 'products'
    ? `${BASE_URL}/products?page=1&limit=20`
    : `${BASE_URL}/search/products?q=Notebook&page=1&limit=20`;

  const res = http.get(url);
  check(res, { [`${ENDPOINT}: status 200`]: (r) => r.status === 200 });
}