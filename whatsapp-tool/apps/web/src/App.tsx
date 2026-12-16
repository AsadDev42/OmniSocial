import { useCallback, useState } from "react";
import { Sidebar, type PageKey } from "./components/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import { Inbox, type ChatFocus } from "./pages/Inbox";
import { Orders } from "./pages/Orders";
import { Payments } from "./pages/Payments";
import { Settings } from "./pages/Settings";
import { Login } from "./pages/Login";
import { clearToken, getToken } from "./api/client";

export function App() {
  const [page, setPage] = useState<PageKey>("dashboard");
  const [authed, setAuthed] = useState<boolean>(() => getToken() !== null);
  // The chat the Inbox should open when it is reached from an order.
  const [chatFocus, setChatFocus] = useState<ChatFocus | null>(null);

  const logout = useCallback(() => {
    clearToken();
    setAuthed(false);
  }, []);

  const navigate = useCallback((next: PageKey) => {
    setChatFocus(null);
    setPage(next);
  }, []);

  const openChat = useCallback((target: ChatFocus) => {
    setChatFocus(target);
    setPage("inbox");
  }, []);

  if (!authed) {
    return <Login onLogin={() => setAuthed(true)} />;
  }

  return (
    <div className="layout">
      <Sidebar active={page} onNavigate={navigate} onLogout={logout} />
      <main className="main">
        {page === "dashboard" && <Dashboard onUnauthorized={logout} />}
        {page === "inbox" && <Inbox onUnauthorized={logout} focus={chatFocus} />}
        {page === "orders" && <Orders onUnauthorized={logout} onOpenChat={openChat} />}
        {page === "payments" && <Payments onUnauthorized={logout} />}
        {page === "settings" && <Settings onUnauthorized={logout} />}
      </main>
    </div>
  );
}
