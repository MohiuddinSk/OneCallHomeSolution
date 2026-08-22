export type Service = { id: string; name: string; slug: string; description: string | null; startingPrice: string | null; category: { id: string; name: string; slug: string } };
export type Booking = { order_id: string; booking_status: string; negotiation_status: string; payment_status: string; payment_method: string; payment_verification_status: string; original_price: string | null; customer_offer: string | null; counter_price: string | null; accepted_price: string | null; requested_date: string; requested_time: string; confirmed_date: string | null; confirmed_time: string | null; service_name: string; category_name: string; alternativeSlots: AlternativeSlot[] };
export type AlternativeSlot = { id: string; date: string; start_time: string; end_time: string; status: string };
export type AdminBooking = Booking & { customer_name: string; customer_phone: string; customer_email: string | null; address: string; customer_notes: string | null; admin_notes: string | null; payment_verified_at: string | null; negotiations: Array<{ actor: string; offered_price: string; message: string | null; created_at: string }> };
export type AdminService = { id: string; name: string; slug: string; description: string | null; starting_price: string | null; active: boolean; category_name: string };
export type Worker = { id: string; name: string; phone: string; email: string | null; address: string | null; skills: string; experience: string | null; notes: string | null; status: string; created_at: string };
type ApiResponse<T> = { success: boolean; data?: T; error?: { message?: string } };
const apiBase = location.hostname === 'localhost' && location.port === '5173' ? 'http://localhost:3000' : '';
const sanitizePhone = (phone: string) => phone.replace(/\s+/g, '');
const sanitizePhoneInput = (input: Record<string, unknown>) => ({ ...input, ...(typeof input.phone === 'string' ? { phone: sanitizePhone(input.phone) } : {}), ...(typeof input.customerPhone === 'string' ? { customerPhone: sanitizePhone(input.customerPhone) } : {}) });

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const response = await fetch(`${apiBase}${path}`, { ...init, credentials: 'include', headers: isForm ? { ...init?.headers } : { 'content-type': 'application/json', ...init?.headers } });
  const body = await response.json().catch(() => ({})) as ApiResponse<T>;
  if (!response.ok || !body.success || body.data === undefined) throw new Error(body.error?.message ?? 'Something went wrong. Please try again.');
  return body.data;
}
const normaliseAdminService = (service: Omit<AdminService, 'active'> & { active: boolean | number }) => ({ ...service, active: Boolean(service.active) });

export const api = {
  listServices: () => request<Service[]>('/api/services'),
  getService: (id: string) => request<Service>(`/api/services/${encodeURIComponent(id)}`),
  createBooking: (input: Record<string, unknown>) => request<{ orderId: string; status: string; negotiationStatus: string; originalPrice: string | null; customerOffer: string | null; requestedDate: string; requestedTime: string; paymentMethod: string; paymentVerificationStatus: string }>('/api/bookings', { method: 'POST', body: JSON.stringify(sanitizePhoneInput(input)) }),
  submitContact: (input: Record<string, unknown>) => request<{ id: string }>('/api/contact', { method: 'POST', body: JSON.stringify(sanitizePhoneInput(input)) }),
  submitWorkerInterest: (input: Record<string, unknown>) => request<Worker>('/api/workers', { method: 'POST', body: JSON.stringify(sanitizePhoneInput(input)) }),
  uploadScreenshot: (orderId: string, phone: string, file: File) => {
    const form = new FormData();
    form.append('phone', sanitizePhone(phone));
    form.append('screenshot', file);
    return request<{ orderId: string; paymentVerificationStatus: string }>(`/api/bookings/${encodeURIComponent(orderId)}/screenshot`, { method: 'POST', body: form });
  },
  screenshotAvailable: (orderId: string, phone: string) => request<{ available: boolean }>(`/api/bookings/${encodeURIComponent(orderId)}/screenshot?phone=${encodeURIComponent(sanitizePhone(phone))}`),
  trackBooking: (orderId: string, phone: string) => request<Booking>(`/api/bookings/${encodeURIComponent(orderId)}?phone=${encodeURIComponent(sanitizePhone(phone))}`),
  negotiate: (orderId: string, input: Record<string, unknown>) => request<unknown>(`/api/bookings/${encodeURIComponent(orderId)}/negotiate`, { method: 'POST', body: JSON.stringify(sanitizePhoneInput(input)) }),
  counterResponse: (orderId: string, input: Record<string, unknown>) => request<unknown>(`/api/bookings/${encodeURIComponent(orderId)}/counter-response`, { method: 'POST', body: JSON.stringify(sanitizePhoneInput(input)) }),
  selectSlot: (orderId: string, input: Record<string, unknown>) => request<unknown>(`/api/bookings/${encodeURIComponent(orderId)}/select-slot`, { method: 'POST', body: JSON.stringify(sanitizePhoneInput(input)) })
  ,adminBookings: (query = '') => request<AdminBooking[]>(`/api/admin/bookings${query}`),
  adminBooking: (orderId: string) => request<AdminBooking>(`/api/admin/bookings/${encodeURIComponent(orderId)}`),
  adminScreenshotUrl: (orderId: string) => request<{ url: string }>(`/api/admin/bookings/${encodeURIComponent(orderId)}/screenshot`),
  verifyPayment: (orderId: string) => request<{ orderId: string; paymentVerificationStatus: string }>(`/api/admin/bookings/${encodeURIComponent(orderId)}/payment/verify`, { method: 'POST' }),
  rejectPayment: (orderId: string) => request<{ orderId: string; paymentVerificationStatus: string }>(`/api/admin/bookings/${encodeURIComponent(orderId)}/payment/reject`, { method: 'POST' }),
  confirmBooking: (orderId: string, input: Record<string, unknown>) => request<unknown>(`/api/admin/bookings/${encodeURIComponent(orderId)}/confirm`, { method: 'POST', body: JSON.stringify(input) }),
  rejectBooking: (orderId: string, input: Record<string, unknown>) => request<unknown>(`/api/admin/bookings/${encodeURIComponent(orderId)}/reject`, { method: 'POST', body: JSON.stringify(input) }),
  counterBooking: (orderId: string, input: Record<string, unknown>) => request<unknown>(`/api/admin/bookings/${encodeURIComponent(orderId)}/counter`, { method: 'POST', body: JSON.stringify(input) }),
  addAdminSlot: (orderId: string, input: Record<string, unknown>) => request<AlternativeSlot>(`/api/admin/bookings/${encodeURIComponent(orderId)}/slots`, { method: 'POST', body: JSON.stringify(input) }),
  completeBooking: (orderId: string) => request<{ orderId: string; status: string }>(`/api/admin/bookings/${encodeURIComponent(orderId)}/complete`, { method: 'POST' }),
  deleteBooking: (orderId: string) => request<{ orderId: string; deleted: boolean }>(`/api/admin/bookings/${encodeURIComponent(orderId)}`, { method: 'DELETE' }),
  sendBookingReminder: (orderId: string) => request<{ type: string; sent: boolean; alreadySent: boolean; error?: string }>(`/api/admin/bookings/${encodeURIComponent(orderId)}/reminder`, { method: 'POST' }),
  retryBookingSms: (orderId: string, type: 'CONFIRMATION' | 'COUNTER_OFFER' | 'REJECTION' | 'ALTERNATIVE_SLOT' | 'REMINDER') => request<unknown>(`/api/admin/bookings/${encodeURIComponent(orderId)}/sms/${type}/retry`, { method: 'POST' }),
  adminServices: async () => (await request<Array<Omit<AdminService, 'active'> & { active: boolean | number }>>('/api/admin/services')).map(normaliseAdminService),
  updateAdminService: async (id: string, input: Record<string, unknown>) => normaliseAdminService(await request<Omit<AdminService, 'active'> & { active: boolean | number }>(`/api/admin/services/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(input) })),
  updateServicesBulk: async (services: Array<{ id: string; startingPrice: number | null; active: boolean | number }>) => (await request<Array<Omit<AdminService, 'active'> & { active: boolean | number }>>('/api/admin/services/bulk', { method: 'PATCH', body: JSON.stringify({ services: services.map((service) => ({ ...service, active: Boolean(service.active) })) }) })).map(normaliseAdminService),
  workers: () => request<Worker[]>('/api/admin/workers'),
  updateWorker: (id: string, status: string) => request<Worker>(`/api/admin/workers/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) })
};
