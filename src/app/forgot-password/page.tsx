"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

import { Button } from "../../components/ui/Button";
import { InputText } from "../../components/ui/InputText";
import { forgotPassword } from "../../services/auth";

import styles from "./forgot-password.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Por favor ingresa tu correo electrónico.");
      return;
    }

    setLoading(true);

    try {
      const response = await forgotPassword(email);

      setMessage(response.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible enviar el correo de recuperación.",
      );
    } finally {
      setLoading(false);
    }
  }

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
          <h1>¿Olvidaste tu contraseña?</h1>

          <p>
            Ingresa el correo asociado a tu cuenta de UHome y te
            enviaremos un enlace para restablecer tu contraseña.
          </p>
        </div>

        <form
          className={styles.form}
          onSubmit={handleSubmit}
        >
          <InputText
            name="email"
            placeholder="Correo electrónico"
            showEmailIcon
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            autoComplete="email"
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
            Enviar enlace de recuperación
          </Button>
        </form>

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