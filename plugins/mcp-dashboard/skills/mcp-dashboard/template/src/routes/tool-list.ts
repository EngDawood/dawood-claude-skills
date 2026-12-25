import { z } from "zod";
import { requireCaller } from "../core/caller.ts";
import { type Handler, json } from "../core/router.ts";
import { allowedTools, inputOf } from "../core/tool-rules.ts";

/** The tools the caller may use, with the JSON schema of their arguments. */
export const describeTools: Handler = async (c) => {
  const tools = allowedTools(await requireCaller(c)).map((t) => ({
    name: t.name,
    title: t.title,
    description: t.description,
    input: z.toJSONSchema(z.object(inputOf(t))),
  }));
  return json({ tools });
};
