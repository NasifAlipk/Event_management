from django.urls import path

from .views import ConversationListView, ConversationMessagesView

urlpatterns = [
    path("conversations/", ConversationListView.as_view(), name="chatbot-conversations"),
    path("conversations/<uuid:public_id>/messages/", ConversationMessagesView.as_view(), name="chatbot-messages"),
]
