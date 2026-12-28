// Inbox: real conversation list + thread, wired to the API.
// - List and thread come from /inbox endpoints (JWT protected).
// - Live updates arrive over /ws: any message/conversation event refreshes
//   the list, and the open thread when it is the affected conversation.
// - Opening a conversation marks it read; the send box posts through the
//   WhatsApp adapter on the server.

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { AiDraft, Conversation, WhatsAppMessage, WsEvent } from "@wat/shared";
import {
  ApiError,
  approveDraft,
  getConversationAutoSend,
  listConversations,
  listDrafts,
  listMessages,
  markConversationRead,
  muteConversation,
  rejectDraft,
  sendMessage,
  setConversationAutoSend,
  unmuteConversation,
  wsProtocols,
  wsUrl,
} from "../api/client";

/** A chat to open straight away, for example from an order's "Open chat" button. */
export interface ChatFocus {
  conversationId?: string;
  waId: string;
}

interface InboxProps {
  onUnauthorized: () => void;
  focus?: ChatFocus | null;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** How often the inbox re-reads itself when the live connection is not available. */
const POLL_MS = 8000;

function sameThread(a: WhatsAppMessage[], b: WhatsAppMessage[]): boolean {
  if (a.length !== b.length) return false;
  const last = a.length - 1;
  return last < 0 || (a[last].id === b[last].id && a[last].status === b[last].status);
}

function kindLabel(message: WhatsAppMessage): string | null {
  switch (message.kind) {
    case "audio":
      return "Voice / audio message";
    case "image":
      return "Photo";
    case "video":
      return "Video";
    case "document":
      return message.filename ? `Document: ${message.filename}` : "Document";
    case "sticker":
      return "Sticker";
    case "location":
      return "Location";
    case "unknown":
      return "Unsupported message type";
    default:
      return null;
  }
}

export function Inbox({ onUnauthorized, focus }: InboxProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  // Phase 4: AI drafts awaiting approval for the open conversation, the
  // owner's in-place edits, and this conversation's auto-send toggle.
  const [aiDrafts, setAiDrafts] = useState<AiDraft[]>([]);
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [autoSend, setAutoSend] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);
  const selectedIdRef = useRef<string | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);
  // Only the chat asked for when the page opened matters, not later changes.
  const focusRef = useRef(focus);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Something went wrong");
    },
    [onUnauthorized],
  );

  const refreshConversations = useCallback(async () => {
    try {
      const list = await listConversations();
      setConversations(list);
      return list;
    } catch (err) {
      handleError(err);
      return [];
    }
  }, [handleError]);

  const refreshMessages = useCallback(
    async (conversationId: string) => {
      try {
        const next = await listMessages(conversationId);
        if (selectedIdRef.current !== conversationId) return; // another chat was opened while this one loaded
        // Keep the same array when nothing changed, so the thread does not jump while polling.
        setMessages((prev) => (sameThread(prev, next) ? prev : next));
      } catch (err) {
        handleError(err);
      }
    },
    [handleError],
  );

  const refreshDrafts = useCallback(
    async (conversationId: string) => {
      try {
        const [pending, auto] = await Promise.all([
          listDrafts({ status: "pending", conversationId }),
          getConversationAutoSend(conversationId),
        ]);
        if (selectedIdRef.current !== conversationId) return;
        setAiDrafts(pending);
        setAutoSend(auto);
      } catch (err) {
        handleError(err);
      }
    },
    [handleError],
  );

  // Initial load; open the chat that was asked for (from an order), else the most recent one.
  useEffect(() => {
    void (async () => {
      const list = await refreshConversations();
      if (selectedIdRef.current) return;
      const wanted = focusRef.current;
      const match = wanted
        ? list.find((c) => (wanted.conversationId && c.id === wanted.conversationId) || c.waId === wanted.waId)
        : undefined;
      if (wanted && !match) setError(`There is no WhatsApp chat with ${wanted.waId} yet.`);
      const pick = match ?? list[0];
      if (pick) setSelectedId(pick.id);
    })();
  }, [refreshConversations]);

  // Load the thread and mark read whenever the selection changes.
  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (!selectedId) {
      setMessages([]);
      return;
    }
    void (async () => {
      await refreshMessages(selectedId);
      await refreshDrafts(selectedId);
      try {
        await markConversationRead(selectedId);
        await refreshConversations();
      } catch (err) {
        handleError(err);
      }
    })();
  }, [selectedId, refreshMessages, refreshConversations, refreshDrafts, handleError]);

  // Live updates over the WebSocket hub. Some hosts (Prisma Compute) do not allow
  // WebSocket servers: the socket then never opens and the poll below keeps the inbox fresh.
  const socketOpenRef = useRef(false);
  useEffect(() => {
    const socket = new WebSocket(wsUrl(), wsProtocols());
    socket.onopen = () => {
      socketOpenRef.current = true;
    };
    socket.onclose = () => {
      socketOpenRef.current = false;
    };
    socket.onmessage = (raw) => {
      let event: WsEvent;
      try {
        event = JSON.parse(String(raw.data)) as WsEvent;
      } catch {
        return;
      }
      if (
        event.type !== "message.created" &&
        event.type !== "message.updated" &&
        event.type !== "conversation.updated" &&
        event.type !== "draft.created" &&
        event.type !== "draft.updated"
      ) {
        return;
      }
      void refreshConversations();
      const payload = event.payload as { conversationId?: string; id?: string } | undefined;
      const affected =
        event.type === "conversation.updated" ? payload?.id : payload?.conversationId;
      if (affected && affected === selectedIdRef.current) {
        void refreshMessages(affected);
        if (event.type === "draft.created" || event.type === "draft.updated") {
          void refreshDrafts(affected);
        }
      }
    };
    return () => socket.close();
  }, [refreshConversations, refreshMessages, refreshDrafts]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (socketOpenRef.current || document.hidden) return;
      void refreshConversations();
      const open = selectedIdRef.current;
      if (open) {
        void refreshMessages(open);
        void refreshDrafts(open);
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [refreshConversations, refreshMessages, refreshDrafts]);

  // Keep the thread pinned to the newest message.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function doSend(): Promise<void> {
    if (!selectedId || draft.trim() === "" || sending) return;
    setSending(true);
    setError("");
    try {
      const message = await sendMessage(selectedId, draft.trim());
      // The live connection can bring the same message before this answer arrives.
      if (selectedIdRef.current === selectedId) {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      }
      setDraft("");
      void refreshConversations();
    } catch (err) {
      handleError(err);
    } finally {
      setSending(false);
    }
  }

  async function doApproveDraft(item: AiDraft): Promise<void> {
    if (!selectedId) return;
    setDraftBusy(true);
    setError("");
    try {
      const edited = draftEdits[item.id];
      await approveDraft(item.id, edited !== undefined && edited !== item.text ? edited : undefined);
      await refreshDrafts(selectedId);
      await refreshMessages(selectedId);
      void refreshConversations();
    } catch (err) {
      handleError(err);
    } finally {
      setDraftBusy(false);
    }
  }

  async function doRejectDraft(item: AiDraft): Promise<void> {
    if (!selectedId) return;
    setDraftBusy(true);
    setError("");
    try {
      await rejectDraft(item.id);
      await refreshDrafts(selectedId);
    } catch (err) {
      handleError(err);
    } finally {
      setDraftBusy(false);
    }
  }

  async function toggleAutoSend(): Promise<void> {
    if (!selectedId) return;
    setDraftBusy(true);
    try {
      setAutoSend(await setConversationAutoSend(selectedId, !autoSend));
    } catch (err) {
      handleError(err);
    } finally {
      setDraftBusy(false);
    }
  }

  // Phase 5 takeover hard stop: pausing automation means the assistant and
  // the checkout flow stay silent on this chat until the owner replies here
  // (which resumes it) or resumes it manually.
  async function toggleBotMuted(): Promise<void> {
    if (!selected) return;
    setDraftBusy(true);
    try {
      const updated = selected.botMuted
        ? await unmuteConversation(selected.id)
        : await muteConversation(selected.id);
      setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err) {
      handleError(err);
    } finally {
      setDraftBusy(false);
    }
  }

  const selected = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="inbox-page">
      <h1>Inbox</h1>
      {error && <p className="form-error">{error}</p>}
      <div className="inbox-layout">
        <div className="conv-list">
          {conversations.length === 0 ? (
            <div className="empty-note">
              No conversations yet. When customers message the store number, their chats will show
              up here.
            </div>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                className={c.id === selectedId ? "conv-item active" : "conv-item"}
                onClick={() => setSelectedId(c.id)}
              >
                <span className="conv-head">
                  <span className="conv-name">{c.displayName ?? c.waId}</span>
                  {c.unreadCount > 0 && <span className="unread-badge">{c.unreadCount}</span>}
                </span>
                <span className="conv-meta">
                  {c.waId} · {formatTime(c.lastMessageAt)}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="thread-panel">
          {selected ? (
            <>
              <div className="thread-head">
                <strong>{selected.displayName ?? selected.waId}</strong>
                <span className="conv-meta">
                  {selected.waId} · {selected.state.replaceAll("_", " ")}
                </span>
                {selected.botMuted && (
                  <p className="form-error">
                    Automation is paused on this chat. Sending a reply or clicking Resume
                    automation turns it back on.
                  </p>
                )}
                <button
                  type="button"
                  className="small-button"
                  disabled={draftBusy}
                  onClick={() => void toggleBotMuted()}
                >
                  {selected.botMuted ? "Resume automation" : "Pause automation (take over)"}
                </button>
                <label className="autosend-toggle">
                  <input
                    type="checkbox"
                    checked={autoSend}
                    disabled={draftBusy}
                    onChange={() => void toggleAutoSend()}
                  />
                  AI auto-send for this chat. Stays off when Review first is on or a reply is
                  flagged.
                </label>
              </div>
              <div className="thread" ref={threadRef}>
                {messages.length === 0 ? (
                  <div className="empty-note">No messages in this conversation yet.</div>
                ) : (
                  messages.map((m) => {
                    const label = kindLabel(m);
                    return (
                      <div
                        key={m.id}
                        className={m.direction === "inbound" ? "bubble in" : "bubble out"}
                      >
                        {label && <div className="bubble-kind">{label}</div>}
                        {m.body && <div className="bubble-body">{m.body}</div>}
                        <div className="bubble-meta">
                          {formatTime(m.timestamp)}
                          {m.direction === "outbound" && <> · {m.status}</>}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {aiDrafts.length > 0 && (
                <div className="draft-panel">
                  <div className="draft-panel-head">
                    AI drafts awaiting your approval ({aiDrafts.length})
                  </div>
                  {aiDrafts.map((item) => (
                    <div className="draft-card" key={item.id}>
                      <div className="conv-meta">
                        {item.kind.replaceAll("_", " ")}, {formatTime(item.createdAt)}
                        {item.edited ? " (edited)" : ""}
                      </div>
                      {item.transcript && (
                        <div className="draft-transcript">
                          Customer said: &ldquo;{item.transcript}&rdquo;
                        </div>
                      )}
                      {item.groundingFlags.length > 0 && (
                        <p className="form-error">
                          Grounding warning: this draft mentions amounts that are not in the
                          store data ({item.groundingFlags.join(", ")}). Check before sending.
                        </p>
                      )}
                      <textarea
                        value={draftEdits[item.id] ?? item.text}
                        rows={3}
                        onChange={(e) =>
                          setDraftEdits((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                      />
                      <div className="toolbar">
                        <button
                          type="button"
                          className="small-button"
                          disabled={draftBusy}
                          onClick={() => void doApproveDraft(item)}
                        >
                          {item.kind === "voice_reply" ? "Approve & send voice reply" : "Approve & send"}
                        </button>
                        <button
                          type="button"
                          className="small-button"
                          disabled={draftBusy}
                          onClick={() => void doRejectDraft(item)}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <form
                className="send-box"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  void doSend();
                }}
              >
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a reply..."
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void doSend();
                    }
                  }}
                />
                <button type="submit" className="primary-button" disabled={sending || draft.trim() === ""}>
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </>
          ) : (
            <div className="empty-note">Select a conversation to read and reply.</div>
          )}
        </div>
      </div>
    </div>
  );
}
