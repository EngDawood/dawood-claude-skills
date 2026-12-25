import { z } from "zod";

export const repo = z
  .string()
  .regex(/^[\w.-]+\/[\w.-]+$/)
  .describe("owner/name");
