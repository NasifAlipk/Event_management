import api from "./api";

export const subscriptionApi = {
  plans: () => api.get("/subscriptions/plans/"),
  quote: (data) => api.post("/subscriptions/quote/", data),
  payWallet: (data) => api.post("/subscriptions/pay/wallet/", data),
  mine: () => api.get("/subscriptions/me/"),
};
