"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import { ToastProvider } from "@/components/ui/Toast";

type Session = {
  user: { name: string; email: string } | null;
};

const initialSession: Session = { user: null };

const sessionContext = createContext<{
  session: Session;
  login: (user: { name: string; email: string }) => void;
  logout: () => void;
} | null>(null);

// TODO: conectar a auth real (T03). Este proveedor de sesión es simulado (mock).
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(initialSession);

  const login = (user: { name: string; email: string }) => {
    setSession({ user });
  };

  const logout = () => {
    setSession({ user: null });
  };

  return (
    <sessionContext.Provider value={{ session, login, logout }}>{children}</sessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(sessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return ctx;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SessionProvider>{children}</SessionProvider>
    </ToastProvider>
  );
}
