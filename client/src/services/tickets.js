import api from "./api";

export const ticketsApi = {
  mine: (orderId) => api.get("/tickets/my/", { params: orderId ? { order_id: orderId } : {} }),
  profile: (params = {}) => api.get("/tickets/profile/", { params }),
  cancelBooking: (orderId) => api.post(`/profile/bookings/${orderId}/cancel/`),
  admin: (params = {}) => api.get("/tickets/admin/", { params }),
};
