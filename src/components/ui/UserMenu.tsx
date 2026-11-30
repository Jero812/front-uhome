"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { notify } from "@/stores/useNotificationStore";
import { useSessionStore } from "@/stores/useSessionStore";

import { Avatar } from "./Avatar";

import styles from "./UserMenu.module.css";

export function UserMenu() {
  const router = useRouter();

  const user = useSessionStore((state) => state.user);
  const logout = useSessionStore((state) => state.logout);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    await logout();

    notify.info("Cerraste sesión.");
    router.replace("/login");
    router.refresh();
  }

  if (!user) {
    return null;
  }

  return (
    <div className={styles.menu}>
      <Avatar
        name={user.fullName}
        size="sm"
      />

      <div className={styles.user}>
        <strong>{user.fullName}</strong>
        <span>{user.email}</span>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className={styles.logout}
        disabled={loading}
      >
        {loading ? "Cerrando sesión..." : "Cerrar sesión"}
      </button>
    </div>
  );
}