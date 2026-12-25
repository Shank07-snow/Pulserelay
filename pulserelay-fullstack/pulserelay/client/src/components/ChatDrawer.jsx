import React, { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";

export function ChatDrawer({
  isOpen,
  onClose,
  messages,
  currentUserId,
  partnerTyping,
  disabled,
  onSendMessage,
  onTypingChange,
}) {
  const [draft, setDraft] = useState("");
  const endRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, partnerTyping]);

  if (!isOpen) return null;

  const handleChange = (value) => {
    setDraft(value);
    onTypingChange(true);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => onTypingChange(false), 1200);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || disabled) return;
    onSendMessage(trimmed);
    setDraft("");
    onTypingChange(false);
  };

  return (
    <aside className="flex h-[62vh] min-h-[380px] w-full flex-col rounded-2xl border border-white/10 bg-surface lg:w-80">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Ephemeral Chat</h3>
          <p className="text-[11px] text-slate-400">Cleared automatically when call ends</p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
        {messages.length === 0 ? (
          <p className="pt-8 text-center text-xs text-slate-500">
            {disabled ? "Match with someone to start chatting." : "Say hello!"}
          </p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
              >
                <span className="mb-0.5 text-[10px] text-slate-500">
                  {mine ? "You" : msg.senderName}
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    mine
                      ? "bg-accent text-white"
                      : "border border-white/10 bg-panel text-slate-200"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        {partnerTyping && (
          <p className="text-[11px] italic text-slate-400">Partner is typing…</p>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-white/10 p-3"
      >
        <input
          type="text"
          value={draft}
          maxLength={400}
          disabled={disabled}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={disabled ? "Not in a call" : "Type a message…"}
          className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-accent focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !draft.trim()}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white transition hover:brightness-110 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
}
