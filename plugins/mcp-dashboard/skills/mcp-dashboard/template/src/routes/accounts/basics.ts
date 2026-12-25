import { type Handler, json } from "../../core/router.ts";
import { store } from "../../env.ts";
import { findAccount } from "./shared.ts";

export const listAccounts: Handler = async ({ env }) => json({ accounts: await store(env).accounts() });

export const getAccount: Handler = async (c) => json({ account: await findAccount(c) });

export const removeAccount: Handler = async (c) => {
  const { id } = await findAccount(c);
  return json({ ok: await store(c.env).deleteAccount(id) });
};
