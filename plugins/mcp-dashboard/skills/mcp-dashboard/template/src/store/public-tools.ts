import { Sessions } from "./sessions.ts";

/** Names of the tools that need no API key. */
export class PublicTools extends Sessions {
  publicTools(): string[] {
    return this.run("SELECT name FROM public_tools").map((r) => r.name);
  }

  setPublicTool(name: string, open: boolean): void {
    this.run(open ? "INSERT OR IGNORE INTO public_tools VALUES (?)" : "DELETE FROM public_tools WHERE name = ?", name);
  }
}
