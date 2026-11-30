"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { InputText } from "../../components/ui/InputText";
import { InputPassword } from "../../components/ui/InputPassword";
import { Button } from "../../components/ui/Button";
import { register } from "../../services/auth";
import { notify } from "../../stores/useNotificationStore";

import styles from "./register.module.css";

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (!email || !password || !fullName || !username) {
      setError("Por favor completa todos los campos.");
      return;
    }

    setLoading(true);

    try {
      await register({
        email,
        password,
        fullName,
        username,
      });

      notify.success("Tu cuenta fue creada. Ya puedes iniciar sesión.");
      router.push("/login");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible crear tu cuenta.",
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

        <form className={styles.form} onSubmit={handleSubmit}>
          <InputText
            name="email"
            placeholder="Correo electrónico"
            showEmailIcon
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <InputPassword
            name="password"
            placeholder="Contraseña"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            required
          />

          <InputText
            name="fullName"
            placeholder="Nombre completo"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            autoComplete="name"
            required
          />

          <InputText
            name="username"
            placeholder="Nombre de usuario"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
          />

          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            fullWidth
          >
            Crear cuenta
          </Button>
        </form>

        <div className={styles.divider} />

        <p className={styles.login}>
          ¿Ya tienes una cuenta?{" "}
          <Link href="/login">
            Iniciar sesión
          </Link>
        </p>
      </section>
    </main>
  );
}