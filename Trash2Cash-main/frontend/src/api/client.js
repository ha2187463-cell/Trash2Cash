const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, options = {}) {
  const token = localStorage.getItem('trash2cash_token');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message || 'Request failed', response.status);
  }

  return data;
}

export const endpoints = {
  login: (payload) => api('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => api('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => api('/auth/me'),
  plans: () => api('/plans'),
  plan: (id) => api(`/plans/${id}`),
  categories: (includeInactive = false) => api(`/categories${includeInactive ? '?includeInactive=true' : ''}`),
  dashboard: () => api('/users/dashboard'),
  leaderboard: (period = 'all-time') => api(`/users/leaderboard?period=${period}`),
  profileDetails: () => api('/users/profile'),
  profile: (payload) => api('/users/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  checkout: (payload) => api('/payments/checkout', { method: 'POST', body: JSON.stringify(payload) }),
  rewards: () => api('/users/rewards'),
  partners: () => api('/partners'),
  redemptions: () => api('/partners/redemptions'),
  redeemOffer: (offerId) => api(`/partners/offers/${offerId}/redeem`, { method: 'POST' }),
  bags: () => api('/bags'),
  quoteBag: (payload) => api('/bags/quote', { method: 'POST', body: JSON.stringify(payload) }),
  createBag: (payload) => api('/bags', { method: 'POST', body: JSON.stringify(payload) }),
  areas: (includeInactive = false) => api(`/bookings/areas${includeInactive ? '?includeInactive=true' : ''}`),
  createBooking: (payload) => api('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  bookings: () => api('/bookings'),
  track: (id) => api(`/bookings/track/${id}`),
  notifications: () => api('/notifications'),
  markNotification: (id) => api(`/notifications/${id}/read`, { method: 'PATCH' }),
  adminOverview: () => api('/admin/overview'),
  adminUsers: () => api('/admin/users'),
  adminUpdateUser: (id, payload) => api(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminBookings: () => api('/admin/bookings'),
  adminUpdateBooking: (id, payload) => api(`/admin/bookings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminBags: () => api('/admin/bags'),
  adminPartners: () => api('/admin/partners'),
  createPartner: (payload) => api('/admin/partners', { method: 'POST', body: JSON.stringify(payload) }),
  updatePartner: (id, payload) => api(`/admin/partners/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminPartnerOffers: () => api('/admin/partner-offers'),
  createPartnerOffer: (payload) => api('/admin/partner-offers', { method: 'POST', body: JSON.stringify(payload) }),
  updatePartnerOffer: (id, payload) => api(`/admin/partner-offers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePartnerOffer: (id) => api(`/admin/partner-offers/${id}`, { method: 'DELETE' }),
  adminRedemptions: () => api('/admin/redemptions'),
  updateRedemptionStatus: (id, payload) => api(`/admin/redemptions/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminSettings: () => api('/admin/settings'),
  adminUpdateSettings: (settings) => api('/admin/settings', { method: 'PUT', body: JSON.stringify({ settings }) }),
  adminMonthly: () => api('/admin/reports/monthly'),
  sendNotification: (payload) => api('/admin/notifications', { method: 'POST', body: JSON.stringify(payload) }),
  createPlan: (payload) => api('/plans', { method: 'POST', body: JSON.stringify(payload) }),
  updatePlan: (id, payload) => api(`/plans/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePlan: (id) => api(`/plans/${id}`, { method: 'DELETE' }),
  createCategory: (payload) => api('/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) => api(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => api(`/categories/${id}`, { method: 'DELETE' }),
  trucks: () => api('/trucks'),
  createTruck: (payload) => api('/trucks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTruck: (id, payload) => api(`/trucks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteTruck: (id) => api(`/trucks/${id}`, { method: 'DELETE' }),
  createArea: (payload) => api('/trucks/areas', { method: 'POST', body: JSON.stringify(payload) }),
  updateArea: (id, payload) => api(`/trucks/areas/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
};
