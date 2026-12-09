"""Small, verified knowledge base for the Eventora support assistant.

Keep this file focused on user-visible behaviour.  It is intentionally separate
from the prompt builder so routes and workflows can be updated without changing
Gemini integration code.
"""

SECTIONS = {
    "general": (
        "Eventora is an event discovery and ticket booking website. Visitors can "
        "browse approved public events. Users can register, sign in, book tickets, "
        "view their tickets and bookings, and manage their profile."
    ),
    "navigation": (
        "The public home page is /home and event discovery is /events. Signed-in "
        "users can use /profile, /my-tickets, /dashboard, and /wallet."
    ),
    "account": (
        "Registration is available at /register and sign-in at /login. Profile "
        "editing and password changes are available from the signed-in profile."
    ),
    "booking": (
        "To book, open an approved event from Explore, choose ticket quantities, "
        "continue to checkout, select an available payment method, and complete the "
        "payment. Successful bookings appear in My Tickets and the profile. The "
        "assistant is read-only and cannot create, cancel, or pay for a booking."
    ),
    "tickets": (
        "Signed-in users can open /my-tickets to view their booking history and use "
        "the ticket action to view the digital ticket and QR code. Ticket access is "
        "limited to the authenticated user's own records."
    ),
    "organizer": (
        "A user can apply to become an organizer from /apply-organizer. After approval, "
        "organizers can create and manage events, view /my-events, and use the organizer "
        "dashboard. Event approval is handled by the application workflow."
    ),
    "subscriptions": (
        "Subscription plans and checkout are available from the subscription flow when "
        "shown in the account. The assistant can explain the visible workflow but cannot "
        "purchase or change a subscription."
    ),
    "wallet": (
        "The signed-in wallet is available at /wallet. Wallet payments and balances are "
        "handled by the checkout flow when Wallet is offered for an event."
    ),
}

KEYWORDS = {
    "booking": ("book", "purchase", "payment", "checkout", "booking"),
    "tickets": ("ticket", "qr", "digital ticket", "booking status"),
    "organizer": ("organizer", "organiser", "create event", "edit event", "my event"),
    "subscriptions": ("subscription", "plan", "premium", "vip plan"),
    "wallet": ("wallet", "balance"),
    "account": ("register", "sign up", "login", "log in", "profile", "password"),
    "navigation": ("where", "find", "navigate", "website", "explore"),
}


def relevant_knowledge(message):
    text = message.casefold()
    selected = ["general"]
    for section, words in KEYWORDS.items():
        if any(word in text for word in words):
            selected.append(section)
    return "\n".join(f"{name.upper()}: {SECTIONS[name]}" for name in dict.fromkeys(selected))
