import { useEffect, useState, useCallback } from "react";
import { BycmeClient, Person } from "../../../generated/shared";

type ThemeMode = "system" | "light" | "dark";

interface StatusBarProps {
  apiClient: BycmeClient;
  currentUser?: Person | null;
  unreadMessagesCount?: number;
  onOpenMessages?: () => void;
  onBrandClick?: () => void;
  onLogout?: () => void;
  onOpenProfile?: () => void;
}

export function StatusBar({
  apiClient,
  currentUser,
  unreadMessagesCount,
  onOpenMessages,
  onBrandClick,
  onLogout,
  onOpenProfile,
}: StatusBarProps) {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [themeMode, setThemeMode] = useState<ThemeMode>("system");

  const checkHealth = useCallback(async () => {
    try {
      const res = await apiClient.getHealth();
      setIsHealthy(res.status === "healthy");
    } catch {
      setIsHealthy(false);
    }
  }, [apiClient]);

  const applyTheme = useCallback((mode: ThemeMode) => {
    setThemeMode(mode);
    localStorage.setItem("bycme-theme", mode);
    if (mode === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else if (mode === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, []);

  const cycleTheme = useCallback(() => {
    if (themeMode === "system") {
      applyTheme("light");
    } else if (themeMode === "light") {
      applyTheme("dark");
    } else {
      applyTheme("system");
    }
  }, [themeMode, applyTheme]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("bycme-theme") as ThemeMode | null;
    if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
      applyTheme(savedTheme);
    } else {
      applyTheme("system");
    }

    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, [checkHealth, applyTheme]);

  const getThemeDetails = () => {
    if (themeMode === "system") return { icon: "💻", text: "Auto" };
    if (themeMode === "light") return { icon: "☀️", text: "Light" };
    return { icon: "🌙", text: "Dark" };
  };

  const themeDetails = getThemeDetails();

  return (
    <header className="status-bar">
      <div className="status-inner">
        <span className="brand-title" onClick={onBrandClick} role="button" tabIndex={0}>
          <span>🚲</span> Bycme
        </span>

        <div className="status-right">
          {currentUser && (
            <button
              type="button"
              className="btn-secondary"
              style={{
                width: "auto",
                padding: "0.2rem 0.6rem",
                fontSize: "0.8rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
                background: unreadMessagesCount && unreadMessagesCount > 0 ? "rgba(37, 99, 235, 0.15)" : undefined,
                borderColor: unreadMessagesCount && unreadMessagesCount > 0 ? "var(--primary-color)" : undefined,
                color: unreadMessagesCount && unreadMessagesCount > 0 ? "var(--primary-color)" : undefined,
              }}
              onClick={onOpenMessages}
              title="Open messages and notifications"
            >
              <span>💬</span>
              <span>Messages{unreadMessagesCount !== undefined && unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ""}</span>
            </button>
          )}

          {currentUser && (
            <div
              className="user-pill"
              title={onOpenProfile ? `Signed in as ${currentUser.email} (Click to view & edit profile)` : `Signed in as ${currentUser.email}`}
              onClick={onOpenProfile}
              role={onOpenProfile ? "button" : undefined}
              tabIndex={onOpenProfile ? 0 : undefined}
              style={{ cursor: onOpenProfile ? "pointer" : "default" }}
            >
              <span>👤</span>
              <span>{currentUser.name}</span>
              {currentUser.roles.length > 0 && (
                <span className="user-role-tag">
                  {currentUser.roles[0] === "Admin"
                    ? "ClubHero"
                    : currentUser.roles[0] === "Manager"
                    ? "HubHero"
                    : currentUser.roles[0]}
                </span>
              )}
            </div>
          )}

          {currentUser && onLogout && (
            <button className="btn-logout" onClick={onLogout} title="Log Out">
              Log Out
            </button>
          )}

          <button
            className="theme-toggle-btn"
            onClick={cycleTheme}
            title={`Theme mode: ${themeMode.toUpperCase()} (Click to toggle)`}
            aria-label="Toggle color theme"
          >
            <span className="theme-icon">{themeDetails.icon}</span>
            <span className="theme-text">{themeDetails.text}</span>
          </button>

          <div
            className="indicator-group"
            title={
              isHealthy === null
                ? "Checking API health..."
                : isHealthy
                  ? "Backend connected"
                  : "Backend unreachable"
            }
          >
            <span
              className={`status-dot ${
                isHealthy === true
                  ? "healthy"
                  : isHealthy === false
                    ? "unhealthy"
                    : "checking"
              }`}
            />
            <span className="status-label">
              {isHealthy === true
                ? "Online"
                : isHealthy === false
                  ? "Offline"
                  : "Connecting..."}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
