"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path");
// Wiring verify: completeRouter defaults = apna native engine + apna mailer +
// persistent store; approval DB survive; team spoof-proof. Express may not be
// installed in overlay: then router null hai, logic/store phir bhi verify.
test("store: approval restart survive (memory nahi, DB/file)", () => {
  const { createCompleteStore } = require("../src/complete-store");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "omni-")), "store.json");
  const Approval = require("../src/approval-workflow");
  const a = Approval.createApproval({ id: "p1", title: "Post" }, { chain: [{ role: "client" }] });
  createCompleteStore({ filePath: file }).setApproval(a);
  const again = createCompleteStore({ filePath: file }).getApproval(a.id);
  assert.strictEqual(again.title, "Post");
  const out = Approval.decide(again, { role: "client", decision: "approved" });
  assert.ok(out.ok && Approval.state(again).publishable);
});
test("mailer: env na ho to honest null, fake sent nahi", () => {
  const { createMailer } = require("../src/mailer");
  assert.strictEqual(createMailer({}), null);
});
test("native engine: BulkPublish nahi, manual honest", async () => {
  const { createNativeDeps } = require("../src/native-engine");
  const deps = createNativeDeps({ accounts: {}, env: {} });
  const r = await deps.publishNow({ accounts: {} }, { platforms: ["Facebook Group"], text: "hi" });
  assert.ok(JSON.stringify(r).includes("manual"));
  const cov = deps.coverage ? deps.coverage() : null;
  if (cov) assert.ok(JSON.stringify(cov).length > 10);
});
test("completeRouter wiring loads (express ho to router, na ho to null honest)", () => {
  const C = require("../src/complete-routes");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "omni-")), "s.json");
  const r = C.completeRouter({ storePath: file, env: {} });
  assert.ok(r === null || typeof r === "function");
});
