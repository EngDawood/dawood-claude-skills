import { defineTool } from "../../core/tool.ts";
import { github } from "../github.ts";
import { repo } from "./repo.ts";

export const repoInfo = defineTool({
  name: "repo_info",
  title: "Look up a public repository",
  description: "Look up a public repository by name. Returns its description, stars, language and license.",
  input: { repo },
  access: "read",
  account: false, // public data: no account, so the owner may open it to everyone
  async run({ repo }) {
    const r = await github(undefined, `/repos/${repo}`);
    return { description: r.description, stars: r.stargazers_count, language: r.language, license: r.license?.spdx_id };
  },
});
