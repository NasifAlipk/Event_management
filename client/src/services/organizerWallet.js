import api from "./api";
export const organizerWalletApi = { get: (params = {}) => api.get("/organizer-wallet/", { params }) };
