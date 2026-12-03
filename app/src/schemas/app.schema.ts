import { z } from "zod";

export const AppVersionSchema = z.object({
  latest_version: z.string(),
  latest_build: z.number().int(),

  minimum_version: z.string(),
  minimum_build: z.number().int(),

  web_url: z.url(),
  download_url: z.url(),
  release_notes: z.string().nullable(),
});
