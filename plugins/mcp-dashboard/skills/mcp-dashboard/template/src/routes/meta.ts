import { connector, tools } from "#service";
import { config } from "../config.ts";
import { adminEmails, emailLoginReady } from "../core/admin.ts";
import { type Handler, json } from "../core/router.ts";

const forDashboard = connector && {
  noun: connector.noun,
  help: connector.help,
  fields: connector.fields,
  quota: Boolean(connector.quota),
};

/** What the dashboard needs to draw itself for this service. */
export const meta: Handler = ({ env }) =>
  json({
    name: config.name,
    title: config.title,
    emails: adminEmails(env),
    emailLogin: emailLoginReady(env),
    connector: forDashboard,
    tools: tools.map(({ name, title }) => ({ name, title })),
  });
