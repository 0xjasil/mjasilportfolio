import { AsyncLocalStorage } from "node:async_hooks";

type RuntimeEnvMap = Record<string, unknown>;

const runtimeEnvStorage = new AsyncLocalStorage<RuntimeEnvMap>();

export function runWithRuntimeEnv<T>(env: unknown, fn: () => T): T {
  if (env && typeof env === "object") {
    return runtimeEnvStorage.run(env as RuntimeEnvMap, fn);
  }
  return fn();
}

function isCompiledDistRun(): boolean {
  const entry = process.argv[1] ?? "";
  return /[\\/]dist[\\/]server\.js$/i.test(entry);
}

function getEnvOrder(isProd: boolean): string[] {
  return isProd
    ? [".env", ".env.local", ".env.production", ".env.production.local"]
    : [".env", ".env.production", ".env.local"];
}

function parseEnvContent(text: string): Record<string, string> {
  const parsed: Record<string, string> = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }
  return parsed;
}

function isProductionFlagSet(): boolean {
  return (
    process.env["NODE_ENV"] === "production" ||
    process.env["VERCEL"] === "1" ||
    process.env["VERCEL_ENV"] === "production" ||
    isCompiledDistRun()
  );
}

async function readLocalEnvFiles(): Promise<Record<string, string>> {
  const merged: Record<string, string> = {};
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const cwd = process.cwd();
    const dirs = [cwd];
    // Support running tests or commands from workspace root while env files live in backend/
    if (!cwd.endsWith(`${path.sep}backend`) && !cwd.endsWith("/backend")) {
      dirs.unshift(path.join(cwd, "backend"));
    }

    const order = getEnvOrder(isProductionFlagSet());
    for (const dir of dirs) {
      for (const file of order) {
        try {
          const text = await fs.readFile(path.join(dir, file), "utf8");
          Object.assign(merged, parseEnvContent(text));
        } catch {
          // Optional env file not present
        }
      }
    }
  } catch {
    // Edge runtimes without node:fs
  }
  return merged;
}

export async function readServerEnv(key: string): Promise<string> {
  if (key in process.env) {
    return (process.env[key] ?? "").trim();
  }

  const runtimeEnv = runtimeEnvStorage.getStore();
  if (runtimeEnv && key in runtimeEnv) {
    const val = runtimeEnv[key];
    return typeof val === "string" ? val.trim() : "";
  }

  const fileVars = await readLocalEnvFiles();
  return (fileVars[key] ?? "").trim();
}

export async function isProductionMode(): Promise<boolean> {
  const nodeEnv = await readServerEnv("NODE_ENV");
  if (nodeEnv === "production") return true;
  if (nodeEnv === "test" || nodeEnv === "development") return false;
  return (
    process.env["VERCEL"] === "1" ||
    process.env["VERCEL_ENV"] === "production" ||
    isCompiledDistRun()
  );
}
