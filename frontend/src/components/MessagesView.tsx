import { useState, useEffect, useCallback } from "react";
import { BycmeClient, SystemMessage, Person } from "../../../generated/shared";
import { AdminSendMessageModal } from "./AdminSendMessageModal";

interface MessagesViewProps {
  apiClient: BycmeClient;
  token: string;
  currentUser: Person;
  onUnreadCountChange?: (unreadCount: number) => void;
}

export function MessagesView({
  apiClient,
  token,
  currentUser,
  onUnreadCountChange,
}: MessagesViewProps) {
  const [messages, setMessages] = useState<SystemMessage[]>([]);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiClient.getMyMessages(token);
      setMessages(list);
      const unread = list.filter((m) => !m.isRead).length;
      if (onUnreadCountChange) {
        onUnreadCountChange(unread);
      }
    } catch {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [apiClient, token, onUnreadCountChange]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const handleMarkAsRead = async (id: string) => {
    setMarkingId(id);
    try {
      const updated = await apiClient.markMessageRead(id, token);
      setMessages((prev) => {
        const next = prev.map((m) => (m.id === id ? updated : m));
        const unread = next.filter((m) => !m.isRead).length;
        if (onUnreadCountChange) onUnreadCountChange(unread);
        return next;
      });
    } catch (err) {
      console.error("Failed to mark message as read:", err);
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await apiClient.markAllMessagesRead(token);
      setMessages((prev) => {
        const next = prev.map((m) => ({ ...m, isRead: true, readAt: new Date().toISOString() }));
        if (onUnreadCountChange) onUnreadCountChange(0);
        return next;
      });
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const filteredMessages = messages.filter((m) => {
    if (filter === "unread") return !m.isRead;
    if (filter === "read") return m.isRead;
    return true;
  });

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "system":
        return <span className="badge-role" style={{ background: "#4a5568", color: "#fff" }}>⚙️ System</span>;
      case "role":
        return <span className="badge-role" style={{ background: "#d97706", color: "#fff" }}>🛡️ Role</span>;
      case "asset":
        return <span className="badge-role" style={{ background: "#059669", color: "#fff" }}>🚲 Asset</span>;
      case "announcement":
        return <span className="badge-role" style={{ background: "#2563eb", color: "#fff" }}>📢 Announcement</span>;
      default:
        return <span className="badge-role" style={{ background: "#6b7280", color: "#fff" }}>💬 {category}</span>;
    }
  };

  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <h3 style={{ margin: "0 0 0.25rem 0", color: "var(--text-main)" }}>
            💬 Messages & System Notifications
          </h3>
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Inbox for system alerts, role updates, and platform communications.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {currentUser.roles.includes("Admin") && (
            <button
              className="btn-secondary"
              style={{ width: "auto", padding: "0.35rem 0.85rem", fontSize: "0.85rem" }}
              onClick={() => setShowAdminModal(true)}
            >
              📢 Broadcast Announcement
            </button>
          )}

          {unreadCount > 0 && (
            <button
              className="btn-primary"
              style={{ width: "auto", padding: "0.35rem 0.85rem", fontSize: "0.85rem" }}
              onClick={handleMarkAllRead}
              disabled={markingAll}
            >
              {markingAll ? "Marking..." : "✓ Mark All as Read"}
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          borderBottom: "1px solid var(--border-color)",
          paddingBottom: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <button
          className={filter === "all" ? "btn-primary" : "btn-secondary"}
          style={{ width: "auto", padding: "0.3rem 1rem", fontSize: "0.85rem" }}
          onClick={() => setFilter("all")}
        >
          All ({messages.length})
        </button>
        <button
          className={filter === "unread" ? "btn-primary" : "btn-secondary"}
          style={{ width: "auto", padding: "0.3rem 1rem", fontSize: "0.85rem" }}
          onClick={() => setFilter("unread")}
        >
          Unread ({unreadCount})
        </button>
        <button
          className={filter === "read" ? "btn-primary" : "btn-secondary"}
          style={{ width: "auto", padding: "0.3rem 1rem", fontSize: "0.85rem" }}
          onClick={() => setFilter("read")}
        >
          Read ({messages.length - unreadCount})
        </button>
      </div>

      {/* Messages List */}
      {loading ? (
        <p style={{ color: "var(--text-muted)", margin: "1rem 0" }}>Loading messages...</p>
      ) : filteredMessages.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--text-muted)" }}>
          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📭</div>
          <p style={{ margin: 0 }}>No messages in this folder.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {filteredMessages.map((msg) => (
            <div
              key={msg.id}
              style={{
                border: msg.isRead ? "1px solid var(--border-color)" : "1px solid var(--primary-color)",
                background: msg.isRead ? "var(--card-bg-subtle)" : "rgba(37, 99, 235, 0.05)",
                borderRadius: "0.5rem",
                padding: "1rem",
                transition: "all 0.15s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "0.5rem",
                  marginBottom: "0.35rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  {!msg.isRead && (
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: "var(--primary-color)",
                        display: "inline-block",
                      }}
                      title="Unread"
                    />
                  )}
                  <strong style={{ fontSize: "1rem", color: "var(--text-main)" }}>
                    {msg.title}
                  </strong>
                  {getCategoryBadge(msg.category)}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {new Date(msg.createdAt).toLocaleString()}
                  </span>
                  {!msg.isRead && (
                    <button
                      className="btn-secondary"
                      style={{
                        width: "auto",
                        padding: "0.2rem 0.6rem",
                        fontSize: "0.75rem",
                        whiteSpace: "nowrap",
                      }}
                      onClick={() => handleMarkAsRead(msg.id)}
                      disabled={markingId === msg.id}
                    >
                      {markingId === msg.id ? "Marking..." : "Mark as Read"}
                    </button>
                  )}
                </div>
              </div>

              <div
                style={{
                  fontSize: "0.9rem",
                  color: "var(--text-main)",
                  lineHeight: "1.4",
                  marginBottom: "0.5rem",
                  whiteSpace: "pre-wrap",
                }}
              >
                {msg.body}
              </div>

              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                From:{" "}
                <span style={{ fontWeight: 500, color: "var(--text-secondary)" }}>
                  {msg.senderName ? msg.senderName : "Bycme Automated System"}
                </span>
                {msg.isRead && msg.readAt && (
                  <span style={{ marginLeft: "1rem" }}>
                    • Read at {new Date(msg.readAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdminModal && (
        <AdminSendMessageModal
          apiClient={apiClient}
          token={token}
          onClose={() => setShowAdminModal(false)}
          onSent={() => loadMessages()}
        />
      )}
    </div>
  );
}
