import { toBase64 } from "./crypto.ts";

const SEALED = "enc:v1:";

/** AES-256-GCM for stored secrets. Nothing is ever stored in the clear: sealing without a secret fails. */
export class Vault {
  private key?: Promise<CryptoKey>;
  private secret?: string;

  constructor(secret?: string) {
    this.secret = secret;
  }

  private getKey(): Promise<CryptoKey> {
    if (!this.secret) return Promise.reject(new Error("ENCRYPTION_KEY is not set"));
    return (this.key ??= crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(this.secret))
      .then((raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"])));
  }

  async seal(text: string): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(text);
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await this.getKey(), plain);
    return `${SEALED}${toBase64(iv)}.${toBase64(new Uint8Array(data))}`;
  }

  /** null when it cannot be decrypted. */
  async open(stored: string): Promise<string | null> {
    try {
      const parts = stored.slice(SEALED.length).split(".");
      const [iv, data] = parts.map((part) => Uint8Array.from(atob(part), (c) => c.charCodeAt(0)));
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await this.getKey(), data));
    } catch {
      return null;
    }
  }
}
