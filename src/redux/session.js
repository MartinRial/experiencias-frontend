export function expiresAt(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return Number.isFinite(exp) ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function saveSession({ token, user }) {
  if (token && user) {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("token", token);
  } else {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("clientRole");
  }
}

export function loadSession() {
  const token = localStorage.getItem("token");
  if (token && expiresAt(token) > Date.now()) {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if ((user?.id || user?._id) && ["creator", "user"].includes(user.role)) {
        return { token, user, loading: false, error: null };
      }
    } catch {
      // Descartar la sesión si el perfil almacenado está dañado.
    }
  }
  saveSession({});
  return undefined;
}
