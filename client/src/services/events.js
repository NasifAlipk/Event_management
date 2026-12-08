import api from "./api";

export const eventsApi = {
  published: (params = {}) => api.get("/events/published/", { params }),
  publishedEvent: (id) => api.get(`/events/published/${id}/`),
  participated: (params = {}) => api.get("/events/participated/", { params }),
  organizer: () => api.get("/events/organizer/"),
  myEvents: (params = {}) => api.get("/my-events/", { params }),
  verificationEvents: () => api.get("/ticket-verification/events/"),
  organizerEvent: (id) => api.get(`/events/organizer/${id}/`),
  create: (data) => api.post("/events/organizer/", data),
  update: (id, data) => api.patch(`/events/organizer/${id}/`, data),
  remove: (id) => api.delete(`/events/organizer/${id}/`),
  cancel: (id) => api.patch(`/events/organizer/${id}/`, { status: "CANCELLED" }),
  admin: (params = {}) => api.get("/events/admin/", { params }),
  adminEvent: (id) => api.get(`/events/admin/${id}/review/`),
  review: (id, status, rejection_reason = "") => api.patch(`/events/admin/${id}/review/`, { status, rejection_reason }),
};
