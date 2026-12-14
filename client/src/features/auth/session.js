// This only reads expiry for the UI. The server still verifies JWT signatures.
export const getTokenExpiration = (token) => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return 0;

    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : 0;
  } catch {
    return 0;
  }
};

export const readStoredSession = (storage) => {
  const token = storage.getItem("token");

  if (getTokenExpiration(token) > Date.now()) {
    try {
      return { token, user: JSON.parse(storage.getItem("user")) };
    } catch {
      // A damaged user record should not prevent signing in again.
    }
  }

  storage.removeItem("token");
  storage.removeItem("user");
  return { token: null, user: null };
};

export const watchSessionExpiration = (token, onExpire) => {
  let timeoutId;
  let stopped = false;

  const checkExpiration = () => {
    if (stopped) return;
    clearTimeout(timeoutId);
    const remaining = getTokenExpiration(token) - Date.now();

    if (remaining <= 0) {
      stopped = true;
      onExpire();
      return;
    }

    // Browsers overflow timeouts longer than about 25 days.
    timeoutId = setTimeout(checkExpiration, Math.min(remaining, 2 ** 31 - 1));
  };

  checkExpiration();
  window.addEventListener("focus", checkExpiration);
  document.addEventListener("visibilitychange", checkExpiration);

  return () => {
    stopped = true;
    clearTimeout(timeoutId);
    window.removeEventListener("focus", checkExpiration);
    document.removeEventListener("visibilitychange", checkExpiration);
  };
};
