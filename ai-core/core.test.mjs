import test from "node:test";
import assert from "node:assert/strict";
import { createAICore, authorizeAction, createModelAdapter, ROLES } from "./core.mjs";
import { demoModel } from "./demo-model.mjs";

test("Chatbot visitor cannot use private actions", () => {
  assert.equal(authorizeAction({ role: ROLES.VISITOR, action: "review_lead", approved: true }).allowed, false);
});
test("Internal actions require authentication", () => {
  assert.equal(authorizeAction({ role: ROLES.INTERNAL, action: "review_lead" }).reason, "authentication_required");
});
test("Side-effect intents require approval", () => {
  assert.equal(authorizeAction({ role: ROLES.VISITOR, action: "capture_lead" }).reason, "approval_required");
});
test("Visitors only receive public knowledge", async () => {
  let requestedScope;
  const ai = createAICore({ adapter: demoModel, getKnowledge: async ({ scope }) => { requestedScope = scope; return []; } });
  const result = await ai.respond({ role: ROLES.VISITOR, message: "Bonjour", tenantId: "tenant-1" });
  assert.equal(result.ok, true);
  assert.equal(requestedScope, "public");
  assert.equal(result.executed, false);
});
test("Internal sessions receive internal scope", async () => {
  let requestedScope;
  const ai = createAICore({ adapter: demoModel, getKnowledge: async ({ scope }) => { requestedScope = scope; return []; } });
  const result = await ai.respond({ role: ROLES.INTERNAL, authenticated: true, message: "Bonjour", tenantId: "tenant-1" });
  assert.equal(result.ok, true);
  assert.equal(requestedScope, "internal");
});
test("Provider interface accepts replacement without changing core", async () => {
  const adapter = createModelAdapter({ name: "another-provider", generate: async () => "Salut" });
  const ai = createAICore({ adapter, getKnowledge: async () => [] });
  const result = await ai.respond({ role: ROLES.VISITOR, message: "Bonjour", tenantId: "tenant-1" });
  assert.equal(result.response, "Salut");
  assert.equal(result.model, "another-provider");
});
test("Invalid message blocked", async () => {
  const ai = createAICore({ adapter: demoModel, getKnowledge: async () => [] });
  const result = await ai.respond({ role: ROLES.VISITOR, message: "  ", tenantId: "tenant-1" });
  assert.equal(result.reason, "invalid_message");
});
