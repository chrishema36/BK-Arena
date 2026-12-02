const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('bk_arena_token');
}

export function setAuthToken(token: string | null) {
  if (token) localStorage.setItem('bk_arena_token', token);
  else localStorage.removeItem('bk_arena_token');
}

export function getOrCreateSessionToken(): string {
  let token = localStorage.getItem('bk_arena_session_token');
  if (!token) {
    token = `sess_${crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)}`;
    localStorage.setItem('bk_arena_session_token', token);
  }
  return token;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (Array.isArray(errBody?.message)) message = errBody.message.join(', ');
      else if (errBody?.message) message = errBody.message;
    } catch {
      // keep status text
    }
    throw new Error(message);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return (await res.text()) as unknown as T;
}

export const api = {
  // Public
  getVenueSummary: () => request<any>('/venues'),
  getSponsors: () => request<any[]>('/sponsors'),
  getCategories: () => request<any[]>('/events/categories'),
  getEvents: (params?: { category?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<any[]>(`/events${suffix}`);
  },
  getEventDetail: (slugOrId: string) => request<any>(`/events/${encodeURIComponent(slugOrId)}`),
  getSeatMap: (slugOrId: string) => request<any>(`/events/${encodeURIComponent(slugOrId)}/seat-map`),
  findBestAvailable: (
    slugOrId: string,
    params: { count: number; maxPriceRwf?: number; tier?: string; areaSide?: string; accessible?: boolean }
  ) => {
    const qs = new URLSearchParams({ count: String(params.count) });
    if (params.maxPriceRwf) qs.set('maxPriceRwf', String(params.maxPriceRwf));
    if (params.tier && params.tier !== 'ANY') qs.set('tier', params.tier);
    if (params.areaSide && params.areaSide !== 'ANY') qs.set('areaSide', params.areaSide);
    if (params.accessible) qs.set('accessible', 'true');
    return request<any>(`/events/${encodeURIComponent(slugOrId)}/best-available?${qs.toString()}`);
  },

  // Reservations & Checkout
  holdReservation: (payload: {
    eventId: string;
    sessionToken: string;
    items: Array<{ inventoryId: string; ticketCategoryId: string }>;
  }) => request<any>('/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  getActiveReservation: (sessionToken: string, eventId?: string) => {
    const qs = new URLSearchParams({ sessionToken });
    if (eventId) qs.set('eventId', eventId);
    return request<any>(`/reservations/active?${qs.toString()}`);
  },
  releaseReservation: (id: string) => request<any>(`/reservations/${id}`, { method: 'DELETE' }),
  checkout: (payload: any) =>
    request<any>('/bookings/checkout', { method: 'POST', body: JSON.stringify(payload) }),
  lookupBookings: (params: { reference?: string; email?: string }) => {
    const qs = new URLSearchParams();
    if (params.reference) qs.set('reference', params.reference);
    if (params.email) qs.set('email', params.email);
    return request<any[]>(`/bookings/lookup?${qs.toString()}`);
  },
  getTicket: (code: string) => request<any>(`/tickets/${encodeURIComponent(code)}`),
  verifyTicketPreview: (qrPayloadOrCode: string) =>
    request<any>('/tickets/verify-preview', {
      method: 'POST',
      body: JSON.stringify({ qrPayloadOrCode }),
    }),

  // Auth
  login: (email: string, password: string) =>
    request<any>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request<any>('/auth/me'),

  // Admin
  getAdminOverview: () => request<any>('/analytics/overview'),
  getAdminAuditLogs: () => request<any[]>('/analytics/audit-logs'),
  exportAdminCsv: () => request<string>('/analytics/export/csv'),
  getAdminEvents: () => request<any[]>('/events/admin/all'),
  createEvent: (payload: any) =>
    request<any>('/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateEvent: (id: string, payload: any) =>
    request<any>(`/events/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteEvent: (id: string) => request<any>(`/events/${id}`, { method: 'DELETE' }),
  getAdminBookings: (search?: string) =>
    request<any[]>(`/bookings/admin${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  cancelBooking: (id: string) => request<any>(`/bookings/admin/${id}/cancel`, { method: 'POST' }),
  refundBooking: (id: string) => request<any>(`/bookings/admin/${id}/refund`, { method: 'POST' }),
  reissueBooking: (id: string) => request<any>(`/bookings/admin/${id}/reissue`, { method: 'POST' }),
  getAdminReservations: () => request<any[]>('/reservations/admin'),
  releaseAdminReservation: (id: string) =>
    request<any>(`/reservations/admin/${id}/release`, { method: 'POST' }),
  getSeatingConfigurations: () => request<any[]>('/seating/configurations'),
  createSection: (payload: any) =>
    request<any>('/seating/sections', { method: 'POST', body: JSON.stringify(payload) }),
  updateSection: (id: string, payload: any) =>
    request<any>(`/seating/sections/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  toggleSeat: (id: string, payload: any) =>
    request<any>(`/seating/seats/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getAdminSponsors: () => request<any[]>('/sponsors/admin'),
  createSponsor: (payload: any) =>
    request<any>('/sponsors', { method: 'POST', body: JSON.stringify(payload) }),
  updateSponsor: (id: string, payload: any) =>
    request<any>(`/sponsors/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSponsor: (id: string) => request<any>(`/sponsors/${id}`, { method: 'DELETE' }),
  deleteSection: (id: string) => request<any>(`/seating/sections/${id}`, { method: 'DELETE' }),
  getAdminTickets: (q?: string) =>
    request<any[]>(`/tickets/admin/list${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getAdminPromotions: () => request<any[]>('/promotions/admin'),
  validatePromoCode: (code: string) =>
    request<any>(`/promotions/validate/${encodeURIComponent(code)}`),
  createPromotion: (payload: any) =>
    request<any>('/promotions', { method: 'POST', body: JSON.stringify(payload) }),
  updatePromotion: (id: string, payload: any) =>
    request<any>(`/promotions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deletePromotion: (id: string) => request<any>(`/promotions/${id}`, { method: 'DELETE' }),
  getAdminContent: () => request<any[]>('/venues/content'),
  updateAdminContent: (key: string, title: string, value: Record<string, any>) =>
    request<any>(`/venues/content/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ title, value }),
    }),
  gateScanTicket: (qrPayloadOrCode: string, markCheckedIn = true) =>
    request<any>('/tickets/gate-scan', {
      method: 'POST',
      body: JSON.stringify({ qrPayloadOrCode, markCheckedIn: String(markCheckedIn) }),
    }),
  getAdminRbac: () => request<any>('/auth/rbac'),
  createStaffUser: (payload: any) =>
    request<any>('/auth/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateStaffUser: (id: string, payload: any) =>
    request<any>(`/auth/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteStaffUser: (id: string) => request<any>(`/auth/users/${id}`, { method: 'DELETE' }),
};
