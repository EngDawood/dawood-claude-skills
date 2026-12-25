// EXAMPLE: one tool that needs no account.
import { z } from "zod";
import { callService } from "../core/errors.ts";
import { defineTool } from "../core/service.ts";

export const tools = [
  defineTool({
    name: "dns_lookup",
    title: "Look up DNS records",
    description: "Look up the public DNS records of a host name. Returns the values with their TTL in seconds.",
    input: {
      host: z.string().regex(/^[\w.-]+$/).describe("Host name, e.g. example.com"),
      type: z.enum(["A", "AAAA", "CNAME", "MX", "TXT", "NS"]).default("A"),
    },
    access: "read",
    async run({ host, type }) {
      const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`;
      const res = await callService(url, { headers: { accept: "application/dns-json" } });
      const { Answer = [] } = (await res.json()) as { Answer?: { data: string; TTL: number }[] };
      return Answer.map((a) => ({ value: a.data, ttl: a.TTL }));
    },
  }),
];
