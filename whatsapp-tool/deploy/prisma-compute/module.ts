// Prisma Composer app root for the WhatsApp tool. From whatsapp-tool/:
// `npm run deploy:compute` (= stage the build + `prisma deploy module.ts` in this folder).
// One Compute service ("web"): the API and the dashboard in one process. The database is its
// OWN Prisma Postgres (never the website's): create it with `prisma postgres create`, then give
// the service its URL as a project env var. See ../../docs/DEPLOY.md.
import { module } from "@prisma/composer";

import web from "./service.ts";

export default module("whatsapp-tool", ({ provision }) => {
  provision(web);
});
