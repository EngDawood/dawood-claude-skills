import type { Store } from "./core/store.ts";

export interface Env {
  /** Opens the dashboard and every tool. At least 24 characters. */
  ADMIN_TOKEN?: string;
  /** Encrypts account credentials and API keys in the Store. */
  ENCRYPTION_KEY?: string;
  ADMIN_EMAILS?: string;
  LOGIN_FROM?: string;
  EMAIL?: SendEmail;
  STORE: DurableObjectNamespace<Store>;
  // Add this service's own variables and bindings here.
}

export const store = (env: Env) => env.STORE.getByName("main");
