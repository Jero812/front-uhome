"use client";

import {
  FormEvent,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { InputText } from "../../components/ui/InputText";
import { InputPassword } from "../../components/ui/InputPassword";
import { Button } from "../../components/ui/Button";

import {
  getRememberedEmail,
  getRememberMe,
} from "../../services/session";
import { getHomeForRole } from "../../lib/roleRoutes";
import { notify } from "../../stores/useNotificationStore";
import { useSessionStore } from "../../stores/useSessionStore";

import styles from "./login.module.css";

function subscribeNoop() {
  return () => {};
}

export default function LoginPage() {
  const router = useRouter();
  const status = useSessionStore((state) => state.status);
  const role = useSessionStore((state) => state.role);
  const login = useSessionStore((state) => state.login);

  const remembered = useSyncExternalStore(
    subscribeNoop,
    getRememberMe,
    () => false,
  );
  const rememberedEmail = useSyncExternalStore(
    subscribeNoop,
    getRememberedEmail,
    () => "",
  );

  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [rememberDraft, setRememberDraft] = useState<boolean | null>(null);

  const email = emailDraft ?? (remembered ? rememberedEmail : "");
  const rememberMe = rememberDraft ?? remembered;

  const [error, setError] = useState("");
  const [loading, setLoading] =
    useState(false);

  // También cubre a quien abre /login con una sesión ya iniciada.
  useEffect(() => {
    if (status === "authenticated") {
      router.replace(getHomeForRole(role));
    }
  }, [router, status, role]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const user = await login(
        {
          email,
          password,
        },
        rememberMe,
      );

      notify.success(`Hola, ${user.fullName}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible iniciar sesión.",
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
              setEmailDraft(event.target.value)
            }
            autoComplete="email"
            required
          />

          <InputPassword
            name="password"
            placeholder="Contraseña"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            autoComplete="current-password"
            required
          />

          <label className={styles.remember}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) =>
                setRememberDraft(
                  event.target.checked,
                )
              }
            />

            <span>Recordarme</span>
          </label>

          {error ? (
            <p
              className={styles.error}
              role="alert"
            >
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
            Iniciar sesión
          </Button>

          <Link
            href="/forgot-password"
            className={styles.forgot}
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </form>

        <div className={styles.divider} />

        <p className={styles.signup}>
          ¿Eres nuevo aquí?{" "}
          <Link href="/register">
            Crear cuenta
          </Link>
        </p>
      </section>
    </main>
  );
}