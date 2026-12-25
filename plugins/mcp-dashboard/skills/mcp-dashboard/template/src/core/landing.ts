/** What the public home page says. */
export interface Landing {
  /** What people get from this server, in a few words. */
  headline: string;
  /** One or two sentences: what it does and for whom. */
  text: string;
  /** Lists the tools by title. Anyone can read the page, so leave it off for a private server. */
  showTools: boolean;
}
