import api from "./api";

export const ticketVerificationApi = {
  verify: (eventId, payload) => api.post(`/ticket-verification/events/${eventId}/verify/`, payload),
  approve: (eventId, ticketId) => api.post(`/ticket-verification/events/${eventId}/tickets/${ticketId}/approve/`),
  reject: (eventId, ticketId) => api.post(`/ticket-verification/events/${eventId}/tickets/${ticketId}/reject/`),
};
