"use client";

import { useEffect } from "react";

import {
  useNotificationStore,
  type AppNotification,
  type NotificationType,
} from "@/stores/useNotificationStore";
import { cx } from "@/utils/classNames";

import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from "./icons";
import styles from "./Notifications.module.css";

/** Los errores permanecen más tiempo para que alcancen a leerse. */
const DURATION_MS: Record<NotificationType, number> = {
  success: 5000,
  info: 5000,
  error: 8000,
};

const ICONS = {
  success: CheckIcon,
  error: AlertIcon,
  info: InfoIcon,
};

function Toast({ notification }: { notification: AppNotification }) {
  const { id, type, message } = notification;
  const dismiss = useNotificationStore((state) => state.dismiss);
  const Icon = ICONS[type];

  useEffect(() => {
    const timeout = window.setTimeout(() => dismiss(id), DURATION_MS[type]);

    return () => window.clearTimeout(timeout);
  }, [dismiss, id, type]);

  return (
    <div
      className={cx(styles.toast, styles[type])}
      role={type === "error" ? "alert" : "status"}
    >
      <Icon size={22} className={styles.icon} />
      <p className={styles.message}>{message}</p>
      <button
        type="button"
        className={styles.close}
        onClick={() => dismiss(id)}
        aria-label="Cerrar notificación"
      >
        <CloseIcon size={18} />
      </button>
    </div>
  );
}

export function Notifications() {
  const notifications = useNotificationStore((state) => state.notifications);

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className={styles.container}>
      {notifications.map((notification) => (
        <Toast key={notification.id} notification={notification} />
      ))}
    </div>
  );
}
