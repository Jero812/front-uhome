"use client";

import {
  FormEvent,
  Suspense,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "../../components/ui/Button";
import { InputPassword } from "../../components/ui/InputPassword";
import { resetPassword } from "../../services/auth";

import styles from "./reset-password.module.css";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!token) {
      setError(
        "Este enlace de recuperación no es válido.",
      );
      return;
    }

    if (password.length < 6) {
      setError(
        "La contraseña debe tener al menos 6 caracteres.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const response = await resetPassword(
        token,
        password,
      );

      setMessage(response.message);

      setTimeout(() => {
        router.replace("/login");
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible restablecer tu contraseña.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
    >
      <InputPassword
        name="password"
        placeholder="Nueva contraseña"
        value={password}
        onChange={(event) =>
          setPassword(event.target.value)
        }
        autoComplete="new-password"
        required
      />

      <InputPassword
        name="confirmPassword"
        placeholder="Confirmar nueva contraseña"
        value={confirmPassword}
        onChange={(event) =>
          setConfirmPassword(event.target.value)
        }
        autoComplete="new-password"
        required
      />

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      {message ? (
        <p
          className={styles.success}
          role="status"
        >
          {message}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="md"
        loading={loading}
        fullWidth
      >
        Restablecer contraseña
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={styles.brand}>
          <img
            src="/images/uhome-logo.svg"
            alt="UHome"
            className={styles.logo}
          />

          <p className={styles.tagline}>
            Encuentra tu lugar, vive a tu manera
          </p>
        </div>

        <div className={styles.divider} />

        <div className={styles.heading}>
          <h1>Crea una nueva contraseña</h1>

          <p>
            Elige una nueva contraseña para tu cuenta de UHome.
          </p>
        </div>

        <Suspense fallback={<p>Cargando...</p>}>
          <ResetPasswordForm />
        </Suspense>

        <div className={styles.divider} />

        <Link
          href="/login"
          className={styles.back}
        >
          ← Volver a iniciar sesión
        </Link>
      </section>
    </main>
  );
}