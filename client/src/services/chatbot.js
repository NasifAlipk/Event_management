import api from "./api";

export const chatbotApi = {
  conversations: () => api.get("/chatbot/conversations/"),
  createConversation: () => api.post("/chatbot/conversations/"),
  messages: (id) => api.get(`/chatbot/conversations/${id}/messages/`),
  send: (id, message) => api.post(`/chatbot/conversations/${id}/messages/`, { message }),
};
