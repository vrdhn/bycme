import React, { useState } from "react";
import { BycmeClient, Person } from "../../../generated/shared";

interface AdminSendMessageModalProps {
  apiClient: BycmeClient;
  token: string;
  recipient?: Person | null;
  onClose: () => void;
  onSent: () => void;
}

export function AdminSendMessageModal({
  apiClient,
  token,
  recipient,
  onClose,
  onSent,
}: AdminSendMessageModalProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("announcement");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError("Title and body are required");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await apiClient.sendAdminMessage(
        {
          recipientId: recipient ? recipient.id : undefined,
          title: title.trim(),
          body: body.trim(),
          category,
        },
        token
      );
      onSent();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to dispatch message");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "520px" }}
      >
        <div className="modal-header">
          <h3>
            {recipient
              ? `Send Message to ${recipient.name}`
              : "Broadcast System Announcement"}
          </h3>
          <button className="btn-close" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="alert-box alert-error">{error}</div>}

          <div className="form-group">
            <label>Recipient Scope</label>
            <input
              type="text"
              readOnly
              disabled
              value={
                recipient
                  ? `${recipient.name} (${recipient.email})`
                  : "All Registered Users (Broadcast)"
              }
              style={{ background: "var(--card-bg-subtle)" }}
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="form-control"
            >
              <option value="announcement">📢 Announcement</option>
              <option value="system">⚙️ System Alert</option>
              <option value="role">🛡️ Role & Permission</option>
              <option value="asset">🚲 Asset Lifecycle</option>
            </select>
          </div>

          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Scheduled Hub Maintenance"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Message Content *</label>
            <textarea
              required
              rows={4}
              placeholder="Enter message text..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              style={{
                width: "100%",
                padding: "0.5rem",
                borderRadius: "0.375rem",
                border: "1px solid var(--border-color)",
                background: "var(--bg-input)",
                color: "var(--text-main)",
                fontFamily: "inherit",
              }}
            />
          </div>

          <div className="modal-actions" style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Sending..." : "Dispatch Message"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
