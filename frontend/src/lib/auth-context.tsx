"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface User {
  id: string;
  email: string;
  is_admin: boolean;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  setAuth: () => {},
  logout: () => {},
  isLoading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>({
    id: "00000000-0000-0000-0000-000000000000",
    email: "bypass@example.com",
    is_admin: true,
    created_at: new Date().toISOString()
  });
  const [token, setToken] = useState<string | null>("dummy-token");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Authentication bypassed: always logged in
  }, []);

  function setAuth(newToken: string, newUser: User) {
    setToken(newToken);
    setUser(newUser);
  }

  function logout() {
    // Auth bypassed, cannot logout
  }

  return (
    <AuthContext.Provider value={{ user, token, setAuth, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
