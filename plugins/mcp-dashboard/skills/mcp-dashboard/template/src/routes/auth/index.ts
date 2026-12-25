import type { Routes } from "../../core/router.ts";
import { requestCode } from "./email.ts";
import { logout } from "./logout.ts";
import { sessionState } from "./session.ts";
import { loginWithToken } from "./token.ts";
import { verifyCode } from "./verify.ts";

export const authRoutes: Routes = {
  "GET /auth/session": sessionState,
  "POST /auth/email": requestCode,
  "POST /auth/verify": verifyCode,
  "POST /auth/token": loginWithToken,
  "POST /auth/logout": logout,
};
