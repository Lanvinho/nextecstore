// Montants en francs CFA (XOF) : le prix express est stocké × 100 comme le reste.
export const SHIPPING = {
  standard: { id: 'standard', label: 'Livraison standard', eta: '3 à 5 jours ouvrés', price: 0, freeFrom: 0 },
  express: { id: 'express', label: 'Livraison express', eta: '24 à 48 h ouvrées', price: 350000, freeFrom: 2500000 },
  pickup: { id: 'pickup', label: 'Retrait en magasin', eta: 'Sous 2 h — Abidjan, Plateau', price: 0 }
};

export const ORDER_STATUSES = {
  pending: { label: 'En attente de paiement', tone: 'warning', step: 0 },
  paid: { label: 'Paiement confirmé', tone: 'info', step: 1 },
  preparing: { label: 'En préparation', tone: 'info', step: 2 },
  shipped: { label: 'Expédiée', tone: 'brand', step: 3 },
  delivered: { label: 'Livrée', tone: 'success', step: 4 },
  cancelled: { label: 'Annulée', tone: 'danger', step: -1 },
  refunded: { label: 'Remboursée', tone: 'muted', step: -1 }
};

export const STATUS_FLOW = ['pending', 'paid', 'preparing', 'shipped', 'delivered'];

export function shippingCost(method, subtotal) {
  if (method === 'express') return subtotal >= SHIPPING.express.freeFrom ? 0 : SHIPPING.express.price;
  return 0;
}

export function computeDiscount(coupon, subtotal) {
  if (!coupon) return 0;
  if (coupon.min_subtotal_cents && subtotal < coupon.min_subtotal_cents) return 0;
  if (coupon.type === 'percent') return Math.round((subtotal * coupon.value) / 100);
  return Math.min(coupon.value, subtotal);
}

export function orderNumber() {
  const y = new Date().getFullYear();
  const n = Math.floor(1000 + Math.random() * 9000);
  return `NXS-${y}-${n}`;
}

export function nowIso() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}
