// Prisma Composer deploy config for the WhatsApp tool (read only by the Prisma 8 CLI's deploy/dev commands, never by
// app code). Found automatically by walking up from module.ts, so no prisma.config.ts is needed
// (a prisma.config.ts at the repo root would also be picked up by the app's Prisma ORM 6.4 CLI).
//
// region: only used when the first deploy creates the Prisma project. Pick the region of the
// website's production database (check Prisma Console) to keep DB latency low.
import { defineConfig } from "@prisma/composer/config";
import { nodeBuild } from "@prisma/composer/node/control";
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control";

export default defineConfig({
  extensions: [prismaCloud({ region: "ap-southeast-1" }), nodeBuild()],
  state: prismaState(),
});
