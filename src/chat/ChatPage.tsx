import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/api";
import { streamChat } from "../api/chat";
import { ApiError } from "../api/client";
import type { ConversationOverview, Message } from "../api/types";
import { GenUIContext } from "../genui/context";
import { localName, useI18n } from "../i18n/i18n";
import { HeaderActions, IconLabel, Logo } from "../ui/bits";
import { Icon } from "../ui/icons";
import type { SendExtras } from "./AssistantMessage";
import { Composer } from "./Composer";
import { ConversationList } from "./ConversationList";
import { MemoryDrawer } from "./MemoryDrawer";
import { MessageList, type UIMessage } from "./MessageList";

type CurrentRestaurant = { name: string; name_ar: string } | null;

const toUI = (m: Message): UIMessage => ({ key: m.id, id: m.id, role: m.role, content: m.content, feedback: m.feedback });

export function ChatPage() {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { conversationId } = useParams();

  const [conversations, setConversations] = useState<ConversationOverview[] | null>(null);
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [restaurant, setRestaurant] = useState<CurrentRestaurant>(null);
  const [busy, setBusy] = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // The conversation the stream is writing to. When the stream creates a conversation we navigate to
  // /c/:id ourselves, and must not reload (and wipe) the messages that are still streaming.
  const activeId = useRef<string | null>(conversationId ?? null);
  // Bumped whenever the visible conversation changes, so a stale stream stops updating the screen.
  const generation = useRef(0);
  const lastSend = useRef<{ text: string; extras?: SendExtras } | null>(null);

  const refreshList = useCallback(() => {
    api.conversations().then(setConversations).catch(() => {});
  }, []);

  useEffect(refreshList, [refreshList]);

  useEffect(() => {
    if ((conversationId ?? null) === activeId.current && (messages.length || !conversationId)) return;
    generation.current++;
    activeId.current = conversationId ?? null;
    setBusy(false);
    setLoadError(null);
    setRestaurant(null);
    setMessages([]);
    if (!conversationId) return;
    const gen = generation.current;
    setLoadingConv(true);
    api
      .conversation(conversationId)
      .then((detail) => {
        if (gen !== generation.current) return;
        setMessages(detail.messages.map(toUI));
        setRestaurant(detail.current_restaurant);
      })
      .catch((e: Error) => gen === generation.current && setLoadError(e.message))
      .finally(() => gen === generation.current && setLoadingConv(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const send = useCallback(
    async (text: string, extras?: SendExtras) => {
      if (busy || !text.trim()) return;
      lastSend.current = { text, extras };
      const gen = generation.current;
      const key = crypto.randomUUID();
      const update = (fn: (m: UIMessage) => UIMessage) => {
        if (gen !== generation.current) return;
        setMessages((list) => list.map((m) => (m.key === key ? fn(m) : m)));
      };
      setMessages((list) => [
        ...list,
        { key: `${key}-user`, role: "user", content: text },
        { key, role: "assistant", content: "", streaming: true, tools: [] },
      ]);
      setBusy(true);
      try {
        for await (const ev of streamChat({
          conversation_id: activeId.current,
          message: text,
          locale,
          ...(extras?.location ? { location: extras.location } : {}),
          ...(extras?.restaurant_id ? { restaurant_id: extras.restaurant_id } : {}),
        })) {
          if (gen !== generation.current) break;
          switch (ev.type) {
            case "conversation":
              if (activeId.current !== ev.data.conversation_id) {
                activeId.current = ev.data.conversation_id;
                navigate(`/c/${ev.data.conversation_id}`, { replace: true });
                refreshList();
              }
              break;
            case "tool_call":
              update((m) => ({ ...m, tools: [...(m.tools ?? []), { id: ev.data.id, name: ev.data.name, done: false, ok: true }] }));
              break;
            case "tool_result":
              update((m) => ({
                ...m,
                tools: (m.tools ?? []).map((x) => (x.id === ev.data.id ? { ...x, done: true, ok: ev.data.ok } : x)),
              }));
              break;
            case "restaurant":
              setRestaurant({ name: ev.data.name, name_ar: ev.data.name_ar });
              break;
            case "delta":
              update((m) => ({ ...m, content: m.content + ev.data.text }));
              break;
            case "message":
              update((m) => ({ ...m, id: ev.data.message_id, content: ev.data.content, feedback: null }));
              break;
            case "error":
              update((m) => ({ ...m, error: ev.data.code === "model_error" ? t("chat.unavailable") : ev.data.message || t("chat.error") }));
              break;
            case "done":
              break;
          }
        }
      } catch (e) {
        if (e instanceof ApiError && e.code === "admin_cannot_chat") {
          // Admins manage the platform; chat is for diners. Explain, then send them to the console.
          update((m) => ({ ...m, error: t("chat.adminCannotChat") }));
          setTimeout(() => navigate("/admin", { replace: true }), 2500);
          return;
        }
        update((m) => ({ ...m, error: e instanceof Error ? e.message : t("chat.error") }));
      } finally {
        update((m) => ({ ...m, streaming: false }));
        if (gen === generation.current) setBusy(false);
        refreshList();
      }
    },
    [busy, locale, navigate, refreshList, t],
  );

  const retry = useCallback(() => {
    const last = lastSend.current;
    if (!last) return;
    // Drop the failed exchange, then send it again.
    setMessages((list) => list.slice(0, -2));
    send(last.text, last.extras);
  }, [send]);

  const remove = useCallback(
    async (id: string) => {
      setConversations((list) => list?.filter((c) => c.id !== id) ?? null);
      await api.deleteConversation(id).catch(() => {});
      if (id === conversationId) navigate("/");
      refreshList();
    },
    [conversationId, navigate, refreshList],
  );

  const genui = useMemo(() => ({ busy, readOnly: false }), [busy]);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const restaurantName = restaurant ? localName(locale, restaurant) : null;

  return (
    <div className="app">
      <aside className={sidebarOpen ? "sidebar sidebar--open" : "sidebar"}>
        <div className="sidebar__brand">
          <Logo />
          <button type="button" className="btn btn--ghost btn--icon sidebar__close" aria-label={t("common.close")} onClick={closeSidebar}>
            <Icon name="x" />
          </button>
        </div>
        <ConversationList conversations={conversations} onDelete={remove} onNavigate={closeSidebar} />
      </aside>
      {sidebarOpen && <div className="sidebar-backdrop" onClick={closeSidebar} />}

      <main className="chat">
        <header className="topbar">
          <button type="button" className="btn btn--ghost btn--icon topbar__menu" aria-label={t("nav.menu")} onClick={() => setSidebarOpen(true)}>
            <Icon name="menu" />
          </button>
          {restaurantName && (
            <span className="chip chip--restaurant truncate" title={`${t("chat.at")} ${restaurantName}`}>
              <Icon name="pin" size={14} />
              <span className="hide-sm">{t("chat.at")}</span> {restaurantName}
            </span>
          )}
          <span className="spacer" />
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setMemoryOpen(true)} aria-label={t("nav.memory")}>
            <IconLabel icon="sparkles" label={t("nav.memory")} />
          </button>
          <HeaderActions place="chat" />
        </header>

        <GenUIContext.Provider value={genui}>
          <div className="chat__scroll">
            {loadingConv && <p className="muted center">{t("chat.loading")}</p>}
            {loadError && <p className="error center">{loadError}</p>}
            {!conversationId && !messages.length && (
              <div className="empty">
                <div className="empty__icon" aria-hidden="true">
                  🍽️
                </div>
                <h1>{t("chat.empty.title")}</h1>
                <p className="muted">{t("chat.empty.body")}</p>
                <div className="quick-replies quick-replies--center">
                  {(["chat.suggest.1", "chat.suggest.2", "chat.suggest.3"] as const).map((k) => (
                    <button key={k} type="button" className="chip chip--button" onClick={() => send(t(k))}>
                      {t(k)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <MessageList messages={messages} onSend={send} onRetry={retry} />
          </div>
        </GenUIContext.Provider>

        <div className="chat__composer">
          <Composer disabled={busy} onSend={send} />
        </div>
      </main>

      {memoryOpen && <MemoryDrawer onClose={() => setMemoryOpen(false)} />}
    </div>
  );
}
