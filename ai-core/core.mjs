/**
 * NEXORA AI Core — provider-independent orchestration prototype.
 * No OpenAI, GPT, API key, or paid service is required.
 * SECURITY: this module does NOT replace server authentication or RLS.
 */
export const ROLES = Object.freeze({ INTERNAL: "internal", VISITOR: "visitor" });
const PUBLIC_ACTIONS = new Set(["answer_faq", "capture_lead", "request_appointment"]);
const INTERNAL_ACTIONS = new Set(["answer_faq", "capture_lead", "request_appointment", "draft_followup", "review_lead"]);
const validRoles = new Set(Object.values(ROLES));

export function createModelAdapter({ name, generate }) {
  if (typeof name !== "string" || !name.trim() || typeof generate !== "function") {
    throw new TypeError("Model adapter requires a name and generate function");
  }
  return Object.freeze({ name, generate });
}

export function permittedActions(role) {
  if (!validRoles.has(role)) throw new Error("Unknown role");
  return [...(role === ROLES.INTERNAL ? INTERNAL_ACTIONS : PUBLIC_ACTIONS)];
}

export function authorizeAction({ role, action, authenticated = false, approved = false }) {
  if (!validRoles.has(role)) return { allowed: false, reason: "unknown_role" };
  if (role === ROLES.INTERNAL && !authenticated) return { allowed: false, reason: "authentication_required" };
  if (!(role === ROLES.INTERNAL ? INTERNAL_ACTIONS : PUBLIC_ACTIONS).has(action)) {
    return { allowed: false, reason: "action_not_allowed" };
  }
  if (["capture_lead", "request_appointment", "draft_followup"].includes(action) && !approved) {
    return { allowed: false, reason: "approval_required" };
  }
  return { allowed: true };
}

export function createAICore({ adapter, getKnowledge }) {
  if (!adapter || typeof adapter.generate !== "function") throw new TypeError("Missing model adapter");
  if (typeof getKnowledge !== "function") throw new TypeError("Missing knowledge provider");
  return Object.freeze({
    model: adapter.name,
    async respond({ role, message, tenantId, authenticated = false, action = "answer_faq", approved = false }) {
      const decision = authorizeAction({ role, action, authenticated, approved });
      if (!decision.allowed) return { ok: false, reason: decision.reason };
      if (typeof message !== "string" || !message.trim() || message.length > 5000) {
        return { ok: false, reason: "invalid_message" };
      }
      if (typeof tenantId !== "string" || !tenantId.trim()) return { ok: false, reason: "tenant_required" };
      // getKnowledge must enforce tenant ownership in a trusted backend.
      // Only public knowledge is requested for visitors.
      const scope = role === ROLES.VISITOR ? "public" : "internal";
      const knowledge = await getKnowledge({ tenantId, scope });
      const output = await adapter.generate({
        message: message.trim(),
        role, action, scope, knowledge
      });
      if (typeof output !== "string" || !output.trim()) {
        return { ok: false, reason: "model_unavailable" };
      }
      // For actions with side effects, no side effects are performed here.
      // A separate authenticated backend executor and validation are required.
      return { ok: true, response: output, model: adapter.name, action, executed: false };
    }
  });
}
