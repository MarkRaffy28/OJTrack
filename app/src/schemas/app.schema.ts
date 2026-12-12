import { z } from "zod";

export const AppVersionSchema = z.object({
  latestVersion: z.string(),
  latestBuild: z.number().int(),

  minimumVersion: z.string(),
  minimumBuild: z.number().int(),

  webUrl: z.url(),
  latestDownloadUrl: z.url().nullable(),
  availableDownloadUrl: z.url().nullable(),
  releaseNotes: z.string().nullable(),
}).nullable();
