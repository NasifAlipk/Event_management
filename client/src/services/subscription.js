import api from "./api";

export const subscriptionApi = {
  plans: () => api.get("/subscriptions/plans/"),
  quote: (data) => api.post("/subscriptions/quote/", data),
  eligibility: () => api.get("/subscriptions/eligibility/"),
  payWallet: (data) => api.post("/subscriptions/pay/wallet/", data),
  payStripe: (data) => api.post("/subscriptions/pay/stripe/", data),
  stripeStatus: (sessionId) => api.get(`/subscriptions/pay/stripe/${sessionId}/`),
  mine: () => api.get("/subscriptions/me/"),
  usage: () => api.get("/subscriptions/usage/"),
};
