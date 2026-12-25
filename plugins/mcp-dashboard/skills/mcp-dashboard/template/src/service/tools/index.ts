// EXAMPLE: one file per tool, listed here in the order people see them.
import { issueCreate } from "./issue-create.ts";
import { repoInfo } from "./repo-info.ts";
import { reposList } from "./repos-list.ts";

export const tools = [reposList, issueCreate, repoInfo];
