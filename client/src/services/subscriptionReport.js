import api from "./api";

export const subscriptionReportApi = {
  list: (params = {}) => api.get("/subscription-report/", { params }),
  planCounts: () => api.get("/subscription-report/plan-counts/"),
};
