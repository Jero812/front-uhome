"use client";

import { create } from "zustand";

import {
  login as requestLogin,
  logout as requestLogout,
  type AuthUser,
  type LoginCredentials,
} from "@/services/auth";
import {
  clearSession,
  getSession,
  onSessionChange,
  saveSession,
} from "@/services/session";

export type RoleName = "student" | "landlord" | "admin";

/**
 * - loading: todavía no se ha leído la sesión guardada (servidor y primer render).
 * - authenticated: hay token y usuario.
 * - anonymous: no hay sesión.
 */
export type SessionStatus = "loading" | "authenticated" | "anonymous";

interface SessionData {
  status: SessionStatus;
  token: string | null;
  user: AuthUser | null;
  role: RoleName | null;
}

interface SessionActions {
  /** Lee la sesión guardada. Se llama una vez al abrir la aplicación. */
  hydrate: () => void;
  login: (
    credentials: LoginCredentials,
    rememberMe: boolean,
  ) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

export type SessionState = SessionData & SessionActions;

const ROLES: readonly string[] = ["student", "landlord", "admin"];

function toRoleName(role: string | undefined): RoleName | null {
  return role !== undefined && ROLES.includes(role) ? (role as RoleName) : null;
}

/** La sesión guardada es la única fuente de verdad del estado. */
function readSession(): SessionData {
  const session = getSession();

  if (!session) {
    return { status: "anonymous", token: null, user: null, role: null };
  }

  return {
    status: "authenticated",
    token: session.token,
    user: session.user,
    role: toRoleName(session.user.role),
  };
}

export const useSessionStore = create<SessionState>()((set) => ({
  status: "loading",
  token: null,
  user: null,
  role: null,

  hydrate: () => {
    // Un token sin usuario (o al revés) no es una sesión válida.
    if (!getSession()) {
      clearSession();
    }

    set(readSession());
  },

  login: async (credentials, rememberMe) => {
    const response = await requestLogin(credentials);

    saveSession(response.access_token, response.user, rememberMe);

    return response.user;
  },

  logout: async () => {
    try {
      await requestLogout();
    } catch {
      // Aunque falle el backend, cerramos la sesión local.
    } finally {
      clearSession();
    }
  },
}));

// Login, logout, un 401 de la API u otra pestaña cambian la sesión guardada;
// el store se actualiza siempre desde aquí.
onSessionChange(() => useSessionStore.setState(readSession()));
