import api from "./api";

export const customersApi = {
  list: (params = {}) => api.get("/customer/customers/", { params }),
  stats: () => api.get("/customer/customers/stats/"),
  block: (customerId) => api.post(`/customer/customers/${customerId}/block/`),
  unblock: (customerId) => api.post(`/customer/customers/${customerId}/unblock/`),
};
