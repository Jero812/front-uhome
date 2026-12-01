import fs from "node:fs";
import path from "node:path";

export type E2ERole = "student" | "landlord" | "admin";

export interface RoleCredentials {
  email: string;
  password: string;
}

const ENV_FILES = [".env.e2e", ".env.local", ".env"];

let envLoaded = false;

function parseEnvLine(line: string): [string, string] | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;

  const separatorIndex = trimmed.indexOf("=");
  if (separatorIndex <= 0) return null;

  const key = trimmed.slice(0, separatorIndex).trim();
  let value = trimmed.slice(separatorIndex + 1).trim();

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }

  return [key, value];
}

/**
 * Carga variables desde .env.e2e / .env.local / .env sin sobrescribir las
 * variables ya definidas en el entorno del sistema.
 */
export function loadE2EEnv(): void {
  if (envLoaded) return;
  envLoaded = true;

  const rootDir = process.cwd();

  for (const filename of ENV_FILES) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const entry = parseEnvLine(line);
      if (!entry) continue;

      const [key, value] = entry;
      if (process.env[key] === undefined && value !== "") {
        process.env[key] = value;
      }
    }
  }
}

export function getBaseUrl(): string {
  loadE2EEnv();

  return (process.env.E2E_BASE_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
}

export function getApiUrl(): string | null {
  loadE2EEnv();

  const raw = process.env.E2E_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return null;

  return raw.replace(/\/+$/, "");
}

export function getRoleCredentials(role: E2ERole): RoleCredentials | null {
  loadE2EEnv();

  const prefix = `E2E_${role.toUpperCase()}`;
  const email = process.env[`${prefix}_EMAIL`]?.trim();
  const password = process.env[`${prefix}_PASSWORD`];

  if (!email || !password) {
    return null;
  }

  return { email, password };
}

export function getMissingEnvHint(role: E2ERole): string {
  const prefix = `E2E_${role.toUpperCase()}`;

  return `Configura ${prefix}_EMAIL y ${prefix}_PASSWORD en .env.e2e para ejecutar esta prueba.`;
}

export function createUniqueTag(prefix: string): string {
  const stamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 6);

  return `${prefix}-${stamp}-${random}`;
}
