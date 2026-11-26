import React, { useState } from "react";
import { BycmeClient, Person, PersonRole } from "../../../generated/shared";

interface AdminRevokeRoleModalProps {
  apiClient: BycmeClient;
  token: string;
  person: Person;
  currentUser: Person;
  onClose: () => void;
  onRevoked: (updated: Person) => void;
}

export function AdminRevokeRoleModal({
  apiClient,
  token,
  person,
  currentUser,
  onClose,
  onRevoked,
}: AdminRevokeRoleModalProps) {
  const availableRoles = person.roles || [];
  const [selectedRole, setSelectedRole] = useState<PersonRole>(availableRoles[0] || "Rider");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) {
      setError("Please select a role to revoke");
      return;
    }

    if (person.id === currentUser.id && selectedRole === "Admin") {
      setError("Cannot revoke your own Admin role");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const updated = await apiClient.revokePersonRole(person.id, selectedRole, token);
      onRevoked(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke role");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.5)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
        padding: "1rem",
      }}
    >
      <div
        className="card modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "480px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "var(--card-bg, #ffffff)",
          borderRadius: "0.5rem",
          boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
          padding: "1.5rem",
        }}
      >
        <div className="modal-header">
          <h3 style={{ margin: 0, color: "#dc2626" }}>🚫 Revoke User Role</h3>
          <button className="btn-close" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <form onSubmit={handleRevoke} className="modal-body">
          {error && <div className="alert-box alert-error">{error}</div>}

          <div style={{ marginBottom: "1rem" }}>
            <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.9rem", color: "var(--text-main)" }}>
              Revoke assigned role for <strong>{person.name}</strong> ({person.email}).
            </p>
            <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
              The role and associated access will be revoked and an explanatory notification will be automatically delivered to the user inbox.
            </p>
          </div>

          <div className="form-group">
            <label>Select Role to Revoke *</label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as PersonRole)}
              className="form-control"
              disabled={isSubmitting || availableRoles.length <= 1}
            >
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role === "Admin" ? "🛡️ ClubHero (Admin)" : role === "Manager" ? "👔 HubHero (Manager)" : "🚲 Resident Rider"}
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              padding: "0.75rem",
              borderRadius: "0.375rem",
              background: "rgba(220, 38, 38, 0.08)",
              border: "1px solid rgba(220, 38, 38, 0.2)",
              fontSize: "0.8rem",
              color: "var(--text-main)",
              marginBottom: "1.25rem",
            }}
          >
            ⚠️ <strong>Safeguard Check</strong>: If the user currently holds an active cycle checkout, revocation will be rejected until the bicycle is returned.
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
              className="btn-danger"
              style={{
                background: "#dc2626",
                color: "#fff",
                border: "none",
                borderRadius: "0.375rem",
                padding: "0.4rem 1rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Revoking..." : "Confirm Revocation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
