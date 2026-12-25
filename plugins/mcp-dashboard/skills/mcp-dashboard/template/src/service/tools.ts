// EXAMPLE: two GitHub tools, one that reads and one that writes.
import { z } from "zod";
import { defineTool } from "../core/service.ts";
import { github } from "./connector.ts";

const repo = z.string().regex(/^[\w.-]+\/[\w.-]+$/).describe("owner/name");

export const tools = [
  defineTool({
    name: "repos_list",
    title: "List repositories",
    description: "List the account's repositories, the most recently updated first. Returns name, description, language and open issue count.",
    input: { limit: z.number().int().min(1).max(100).default(20) },
    access: "read",
    async run({ limit }, { credentials }) {
      const repos: any[] = await github(credentials, `/user/repos?sort=updated&per_page=${limit}`);
      return repos.map((r) => ({ name: r.full_name, description: r.description, language: r.language, openIssues: r.open_issues_count }));
    },
  }),
  defineTool({
    name: "issue_create",
    title: "Create an issue",
    description: "Open an issue in a repository as the account. Everyone who can see the repository sees it. Returns its number and URL.",
    input: { repo, title: z.string().min(1), body: z.string().optional() },
    access: "write",
    async run({ repo, title, body }, { credentials }) {
      const issue = await github(credentials, `/repos/${repo}/issues`, { method: "POST", body: JSON.stringify({ title, body }) });
      return { number: issue.number, url: issue.html_url };
    },
  }),
];
