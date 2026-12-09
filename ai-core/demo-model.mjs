import { createModelAdapter } from "./core.mjs";

// Deterministic offline demonstration: NOT an LLM, no claims of generative AI.
export const demoModel = createModelAdapter({
  name: "nexora-demo-rules",
  async generate({ role, action }) {
    if (action === "request_appointment") return "Demande de rendez-vous préparée (démonstration). Aucune réservation effectuée.";
    if (action === "capture_lead") return "Collecte de prospect préparée (démonstration). Aucune donnée enregistrée.";
    if (action === "draft_followup") return "Brouillon de relance de démonstration. Aucun message envoyé.";
    if (action === "review_lead") return "Analyse de prospect indisponible en mode démonstration.";
    return role === "visitor"
      ? "Bonjour ! Bienvenue. Je suis un assistant de démonstration. Pour une réponse précise, contactez l'entreprise."
      : "Bonjour ! Jarvis fonctionne en mode de démonstration hors ligne. Aucun modèle IA externe n'est actuellement connecté.";
  }
});
