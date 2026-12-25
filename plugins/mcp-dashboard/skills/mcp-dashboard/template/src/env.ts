import type { Store } from "./store/index.ts";

export interface Env {
  /** Opens the dashboard and every tool. At least 24 characters. */
  ADMIN_TOKEN?: string;
  /** Encrypts account credentials and API keys in the Store. */
  ENCRYPTION_KEY?: string;
  ADMIN_EMAILS?: string;
  LOGIN_FROM?: string;
  EMAIL?: SendEmail;
  /** How often one visitor may call public tools. Without it no tool is public. */
  PUBLIC_LIMIT?: RateLimit;
  STORE: DurableObjectNamespace<Store>;
  // Add this service's own variables and bindings here.
}

export const store = (env: Env) => env.STORE.getByName("main");
