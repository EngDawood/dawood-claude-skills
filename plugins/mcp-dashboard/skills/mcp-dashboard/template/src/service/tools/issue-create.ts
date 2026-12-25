import { z } from "zod";
import { defineTool } from "../../core/tool.ts";
import { github } from "../github.ts";
import { repo } from "./repo.ts";

export const issueCreate = defineTool({
  name: "issue_create",
  title: "Create an issue",
  description:
    "Open an issue in a repository as the account. " +
    "Everyone who can see the repository sees it. Returns its number and URL.",
  input: { repo, title: z.string().min(1), body: z.string().optional() },
  access: "write",
  async run({ repo, title, body }, { credentials }) {
    const request = { method: "POST", body: JSON.stringify({ title, body }) };
    const issue = await github(credentials.token, `/repos/${repo}/issues`, request);
    return { number: issue.number, url: issue.html_url };
  },
});
