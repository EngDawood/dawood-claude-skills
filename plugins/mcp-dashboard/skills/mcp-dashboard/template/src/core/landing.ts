/** One entry of the moving band; `logo` is a file in public/, such as "/app/logos/acme.svg". */
export interface LoopItem {
  name: string;
  logo?: string;
}

/** What the public home page says. */
export interface Landing {
  /** What people get from this server, in a few words. */
  headline: string;
  /** One or two sentences: what it does and for whom. */
  text: string;
  /** Lists the tools by title. Anyone can read the page, so leave it off for a private server. */
  showTools: boolean;
  /** The band that passes by without end, under the headline: a short label and at least five items. */
  loop: { label: string; items: LoopItem[] };
}
