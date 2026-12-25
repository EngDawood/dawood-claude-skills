import { z } from "zod";
import { defineTool } from "../../core/tool.ts";
import { github } from "../github.ts";

export const reposList = defineTool({
  name: "repos_list",
  title: "List repositories",
  description:
    "List the account's repositories, the most recently updated first. " +
    "Returns name, description, language and open issue count.",
  input: { limit: z.number().int().min(1).max(100).default(20) },
  access: "read",
  async run({ limit }, { credentials }) {
    const repos: any[] = await github(credentials.token, `/user/repos?sort=updated&per_page=${limit}`);
    return repos.map((r) => ({
      name: r.full_name,
      description: r.description,
      language: r.language,
      openIssues: r.open_issues_count,
    }));
  },
});
