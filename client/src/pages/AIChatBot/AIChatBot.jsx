import { useEffect, useRef, useState } from "react";
import {
  Bot,
  History,
  Minus,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";

import { chatbotApi } from "../../services/chatbot";

export default function AIChatBot() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [conversations, setConversations] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const endRef = useRef(null);

  const createConversation = async () => {
    setError("");
    const { data } = await chatbotApi.createConversation();
    setConversation(data.conversation);
    setMessages([]);
  };

  const loadHistory = async () => {
    try {
      const { data } = await chatbotApi.conversations();
      setConversations(data.conversations || []);
    } catch {
      setError("Unable to load conversation history.");
    }
  };

  const selectConversation = async (item) => {
    try {
      const { data } = await chatbotApi.messages(item.id);
      setConversation(item);
      setMessages(data.messages || []);
      setShowHistory(false);
    } catch {
      setError("Unable to load that conversation.");
    }
  };

  const openAssistant = () => {
    if (open) {
      setOpen(false);
      setShowHistory(false);
      return;
    }
    setOpen(true);
    setMinimized(false);
    loadHistory();
  };

  useEffect(() => {
    if (!open || conversation) return undefined;
    const timer = window.setTimeout(() => {
      createConversation().catch(() =>
        setError("Unable to start the assistant."),
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, conversation]);

  useEffect(() => {
    const openChat = () => openAssistant();
    window.addEventListener("eventora-open-chat", openChat);
    return () => window.removeEventListener("eventora-open-chat", openChat);
    // openAssistant intentionally reads current open/conversation state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation, open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async (event) => {
    event.preventDefault();
    const content = input.trim();
    if (!content || !conversation || loading) return;
    setInput("");
    setError("");
    setLoading(true);
    setMessages((current) => [...current, { role: "user", content }]);
    try {
      const { data } = await chatbotApi.send(conversation.id, content);
      setMessages((current) => [...current, data.message]);
    } catch (requestError) {
      setInput(content);
      setMessages((current) => current.slice(0, -1));
      setError(
        requestError.response?.data?.detail ||
          "The assistant could not respond.",
      );
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    setConversation(null);
    setMessages([]);
    setError("");
    try {
      await createConversation();
    } catch {
      setError("Unable to start a new conversation.");
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open Eventora assistant"
        onClick={openAssistant}
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full border border-[#00ff85]/60 bg-[#00ff85] text-black shadow-lg shadow-[#00ff85]/20 transition hover:scale-105"
        style={{
          bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
          right: "calc(1.25rem + env(safe-area-inset-right))",
        }}
      >
        <Bot size={25} />
      </button>
      {open && (
        <div
          className={`fixed z-[60] flex w-[min(24rem,calc(100vw-2rem))] max-w-sm flex-col overflow-hidden rounded-2xl border border-[#00ff85]/30 bg-[#111a25] text-white shadow-2xl ${minimized ? "h-auto" : "h-[min(620px,calc(100dvh-2rem))] max-h-[calc(100dvh-2rem)]"}`}
          style={{
            bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
            right: "calc(1.25rem + env(safe-area-inset-right))",
          }}
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#16252c] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#00ff85] text-black">
                <Bot size={17} />
              </span>
              <div>
                <p className="text-sm font-semibold">Eventora Assistant</p>
                <p className="text-[10px] text-[#00ff85]">
                  Events, tickets and help
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Conversation history"
                onClick={() => { setShowHistory((value) => !value); loadHistory(); }}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10"
              >
                <History size={15} />
              </button>
              <button
                type="button"
                aria-label="New conversation"
                onClick={reset}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10"
              >
                <Plus size={16} />
              </button>
              <button
                type="button"
                aria-label="Clear conversation"
                onClick={reset}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                aria-label="Minimize assistant"
                onClick={() => setMinimized((value) => !value)}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10"
              >
                {minimized ? <Plus size={16} /> : <Minus size={16} />}
              </button>
              <button
                type="button"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>
          </div>
          {showHistory && !minimized && (
            <div className="border-b border-white/10 bg-[#0d1420] p-3">
              <p className="mb-2 text-xs uppercase tracking-wider text-slate-500">Previous conversations</p>
              {conversations.length ? conversations.map((item) => (
                <button key={item.id} type="button" onClick={() => selectConversation(item)} className="block w-full truncate rounded px-2 py-2 text-left text-sm text-slate-300 hover:bg-white/10">{item.title}</button>
              )) : <p className="text-xs text-slate-500">No previous conversations.</p>}
            </div>
          )}
          {!minimized && (
            <>
              <div
                className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4"
              >
                {!messages.length && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-slate-300">
                    Hi! Ask me about upcoming events, tickets, bookings, or how
                    to use Eventora.
                  </div>
                )}
                {messages.map((message, index) => (
                  <div
                    key={`${message.created_at || "message"}-${index}`}
                    className={`max-w-[88%] rounded-xl px-3 py-2 text-sm ${message.role === "user" ? "ml-auto bg-[#00ff85] text-black" : "bg-white/[0.08] text-slate-200"}`}
                  >
                    {message.content}
                  </div>
                ))}
                {loading && (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <RefreshCw size={13} className="animate-spin" /> Thinking...
                  </div>
                )}
                {error && (
                  <div className="rounded-lg border border-red-400/30 bg-red-400/10 p-2 text-xs text-red-200">
                    {error}
                      {conversation && input.trim() && !loading && (
                        <button
                          type="button"
                          onClick={() => send({ preventDefault: () => {} })}
                          className="ml-2 underline"
                        >
                          Retry
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => setError("")}
                      className="ml-2 underline"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
                <div ref={endRef} />
              </div>
              <form
                onSubmit={send}
                className="flex shrink-0 gap-2 border-t border-white/10 p-3"
              >
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  maxLength={2000}
                  placeholder="Ask Eventora..."
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d1420] px-3 py-2 text-sm outline-none focus:border-[#00ff85]/50"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#00ff85] text-black disabled:opacity-40"
                >
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
