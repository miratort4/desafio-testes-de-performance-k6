import { Trend, Rate, Counter } from 'k6/metrics';

// Trend: mede a duração de uma ação específica (ex: tempo de checkout)
export const checkoutDuration = new Trend('checkout_duration', true);

// Rate: mede a taxa de sucesso (ex: quantos % dos checkouts deram certo)
export const checkoutSuccessRate = new Rate('checkout_success_rate');

// Counter: conta quantas vezes uma ação ocorreu (ex: quantos pedidos criados)
export const ordersCreated = new Counter('orders_created_total');