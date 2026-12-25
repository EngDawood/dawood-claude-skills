import { type Handler, json } from "../../core/router.ts";
import { openCredentials } from "./shared.ts";

/** The saved credentials in full, for Show and Copy. */
export const showCredentials: Handler = async (c) => json({ credentials: await openCredentials(c) });
