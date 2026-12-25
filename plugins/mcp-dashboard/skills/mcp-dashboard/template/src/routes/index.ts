// Every route of the worker, one file each. Who may call them:
// /api/*    people logged in to the dashboard (checked in src/index.ts)
// /auth/*   everyone, but only from the dashboard's own pages
// the rest  see requireCaller, which each of them calls; the home page is public
import { connector } from "#service";
import type { Routes } from "../core/router.ts";
import { accountRoutes } from "./accounts/index.ts";
import { authRoutes } from "./auth/index.ts";
import { home } from "./home.ts";
import { keyRoutes } from "./keys/index.ts";
import { mcp } from "./mcp.ts";
import { meta } from "./meta.ts";
import { endOtherSessions, listSessions } from "./sessions.ts";
import { runToolOverHttp } from "./tool-call.ts";
import { describeTools } from "./tool-list.ts";
import { listToolSettings, setPublic } from "./tool-settings.ts";
import { usage } from "./usage.ts";

export const routes: Routes = {
  "GET /": home,
  "* /mcp": mcp,
  "GET /v1/tools": describeTools,
  "POST /v1/tools/:name": runToolOverHttp,
  ...authRoutes,
  ...(connector ? accountRoutes : {}),
  ...keyRoutes,
  "GET /api/meta": meta,
  "GET /api/tools": listToolSettings,
  "PATCH /api/tools/:name": setPublic,
  "GET /api/usage": usage,
  "GET /api/sessions": listSessions,
  "DELETE /api/sessions": endOtherSessions,
};
