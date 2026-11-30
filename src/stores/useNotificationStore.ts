"use client";

import { create } from "zustand";

export type NotificationType = "success" | "error" | "info";

export interface AppNotification {
  id: number;
  type: NotificationType;
  message: string;
}

interface NotificationState {
  notifications: AppNotification[];
  show: (type: NotificationType, message: string) => void;
  dismiss: (id: number) => void;
}

const MAX_VISIBLE = 3;

let nextId = 1;

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],

  show: (type, message) =>
    set((state) => {
      // Si el mismo mensaje ya está visible, se reemplaza en vez de repetirlo.
      const others = state.notifications.filter(
        (item) => item.type !== type || item.message !== message,
      );

      return {
        notifications: [...others, { id: nextId++, type, message }].slice(
          -MAX_VISIBLE,
        ),
      };
    }),

  dismiss: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
}));

/** Atajo para mostrar notificaciones desde cualquier parte de la aplicación. */
export const notify = {
  success: (message: string) =>
    useNotificationStore.getState().show("success", message),
  error: (message: string) =>
    useNotificationStore.getState().show("error", message),
  info: (message: string) =>
    useNotificationStore.getState().show("info", message),
};
