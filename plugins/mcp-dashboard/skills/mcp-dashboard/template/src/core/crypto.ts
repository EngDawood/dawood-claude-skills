// Hashes and random values.

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

export const randomToken = () =>
  toBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/** Eight digits: with the limits in store/logins.ts, guessing has no realistic chance. */
export function randomCode(): string {
  const limit = 4_200_000_000; // largest multiple of 1e8 below 2^32, to avoid bias
  let n: number;
  do n = crypto.getRandomValues(new Uint32Array(1))[0];
  while (n >= limit);
  return String(n % 100_000_000).padStart(8, "0");
}
