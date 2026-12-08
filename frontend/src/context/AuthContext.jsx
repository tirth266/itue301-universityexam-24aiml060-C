import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [role, setRole] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    const storedRole = localStorage.getItem("role");

    let parsedUser = null;
    if (storedUser) {
      try {
        parsedUser = JSON.parse(storedUser);
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("role");
        setReady(true);
        return;
      }
    }

    if (storedToken) {
      setToken(storedToken);
    }
    if (parsedUser !== null) {
      setUser(parsedUser);
    }
    if (storedRole) {
      setRole(storedRole);
    }
    setReady(true);
  }, []);

  const login = (tokenValue, userValue, roleValue) => {
    const resolvedRole = roleValue || userValue?.role || null;
    setToken(tokenValue || null);
    setUser(userValue ?? null);
    setRole(resolvedRole);

    if (tokenValue) {
      localStorage.setItem("token", tokenValue);
    } else {
      localStorage.removeItem("token");
    }

    if (userValue !== undefined && userValue !== null) {
      localStorage.setItem("user", JSON.stringify(userValue));
    } else {
      localStorage.removeItem("user");
    }

    if (resolvedRole) {
      localStorage.setItem("role", resolvedRole);
    } else {
      localStorage.removeItem("role");
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setRole(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
  };

  const value = {
    user,
    token,
    role,
    login,
    logout,
    ready,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
