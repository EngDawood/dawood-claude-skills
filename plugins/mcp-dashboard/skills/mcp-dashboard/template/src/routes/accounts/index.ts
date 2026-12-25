import type { Routes } from "../../core/router.ts";
import { addAccount } from "./add.ts";
import { changeAccount } from "./change.ts";
import { getAccount, listAccounts, removeAccount } from "./basics.ts";
import { showCredentials } from "./credentials.ts";
import { showQuota } from "./quota.ts";
import { testAccount } from "./test.ts";

/** Only there when the service connects accounts, so `connector` is set in all of them. */
export const accountRoutes: Routes = {
  "GET /api/accounts": listAccounts,
  "POST /api/accounts": addAccount,
  "GET /api/accounts/:id": getAccount,
  "PATCH /api/accounts/:id": changeAccount,
  "DELETE /api/accounts/:id": removeAccount,
  "GET /api/accounts/:id/credentials": showCredentials,
  "GET /api/accounts/:id/quota": showQuota,
  "POST /api/accounts/:id/test": testAccount,
};
