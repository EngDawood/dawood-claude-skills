import { connector, tools } from "#service";
import { z } from "zod";
import { requireCaller } from "../core/caller.ts";
import { listAccounts } from "../core/choose-account.ts";
import { HttpError } from "../core/errors.ts";
import { type Handler, json } from "../core/router.ts";
import { runTool } from "../core/run-tool.ts";
import { inputOf } from "../core/tool-rules.ts";

/** One tool over plain HTTP: its arguments as JSON in, `{ result }` out. */
export const runToolOverHttp: Handler = async (c) => {
  const caller = await requireCaller(c);
  if (connector && !caller.publicTools && c.params.name === "accounts_list") {
    return json({ result: await listAccounts(c.env, caller) });
  }
  const tool = tools.find((t) => t.name === c.params.name);
  if (!tool) throw new HttpError(`unknown tool: ${c.params.name}`, 404);
  const args = z.object(inputOf(tool)).safeParse(await c.body());
  if (!args.success) throw new HttpError(z.prettifyError(args.error));
  return json({ result: (await runTool(c.env, c.ctx, caller, tool, args.data)) ?? null });
};
