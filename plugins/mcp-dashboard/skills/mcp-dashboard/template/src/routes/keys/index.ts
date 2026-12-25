import type { Routes } from "../../core/router.ts";
import { addKey } from "./add.ts";
import { changeKey, listKeys, removeKey } from "./basics.ts";
import { regenerateKey, showToken } from "./token.ts";

export const keyRoutes: Routes = {
  "GET /api/keys": listKeys,
  "POST /api/keys": addKey,
  "PATCH /api/keys/:id": changeKey,
  "DELETE /api/keys/:id": removeKey,
  "GET /api/keys/:id/token": showToken,
  "POST /api/keys/:id/regenerate": regenerateKey,
};
