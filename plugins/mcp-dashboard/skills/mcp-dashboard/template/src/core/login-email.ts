import { config } from "../config.ts";
import type { Env } from "../env.ts";
import { errorMessage } from "./errors.ts";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** Failures are only logged: the visitor must not learn whether the address may log in. */
export async function sendCode(env: Env, to: string, code: string): Promise<void> {
  const lines = [
    `Your ${config.title} login code is ${code}`,
    "It works once, for 10 minutes. If you did not ask for it, ignore this email: " +
      "the code is useless without the browser that requested it.",
  ];
  try {
    await env.EMAIL!.send({
      to,
      from: { email: env.LOGIN_FROM!, name: config.title },
      subject: `Your ${config.title} login code`,
      text: lines.join("\n\n"),
      html: lines.map((l) => `<p>${escape(l).replace(code, `<b>${code}</b>`)}</p>`).join(""),
    });
  } catch (e) {
    console.error(`login email not sent: ${errorMessage(e)}`);
  }
}
