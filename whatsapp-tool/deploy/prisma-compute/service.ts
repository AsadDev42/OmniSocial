// Prisma Compute service declaration (Prisma Composer). Pure data: nothing here runs at import.
//
// The app is the folder `npm run stage:compute` builds in <whatsapp-tool>/.compute-artifact
// (compiled API + dashboard + production node_modules). Composer copies it verbatim; the
// platform starts apps/api/dist/index.js after exporting PORT and HOST=0.0.0.0, which the API
// reads (PORT) and binds (all interfaces).
//
// No `deps` / `input`: settings come from plain process.env, set as Prisma project environment
// variables (`npx prisma project env add ... --role production`, run from this folder):
// NODE_ENV, JWT_SECRET, DATABASE_URL, OWNER_EMAIL, OWNER_PASSWORD.
import node from "@prisma/composer/node";
import { compute } from "@prisma/composer-prisma-cloud";

export default compute({
  name: "web",
  deps: {},
  build: node({ module: import.meta.url, dir: "../../.compute-artifact", entry: "apps/api/dist/index.js" }),
});
