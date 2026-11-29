"use client";

import { AlertCircle, CheckCircle2, Info, LoaderCircle, Send } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Tooltip } from "@/components/tooltip";

// Allineato al cap server-side (MAX_SUGGESTION_MESSAGE_LENGTH in
// webapp/src/app/api/recipe-suggestion/route.ts): duplicato qui solo per il vincolo
// dell'input (maxLength + contatore), la validazione reale resta lato server.
const MAX_MESSAGE_LENGTH = 2000;

type SubmissionStatus = "idle" | "submitting" | "accepted" | "rejected" | "error";

type RecipeSuggestionResponse = {
  status?: unknown;
  reason?: unknown;
  error?: unknown;
};

const GENERIC_ERROR_MESSAGE = "Non è stato possibile inviare la proposta. Riprova più tardi.";

function readResultMessage(json: RecipeSuggestionResponse | null): { status: SubmissionStatus; message: string | null } {
  if (json?.status === "accepted") {
    return { status: "accepted", message: null };
  }
  if (json?.status === "rejected") {
    return {
      status: "rejected",
      message: typeof json.reason === "string" && json.reason.trim() ? json.reason : "Il testo non è stato accettato.",
    };
  }
  return {
    status: "error",
    message: typeof json?.error === "string" && json.error.trim() ? json.error : GENERIC_ERROR_MESSAGE,
  };
}

export function RecipeSuggestionForm() {
  const [message, setMessage] = useState("");
  const [hasConsented, setHasConsented] = useState(false);
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const trimmedMessage = message.trim();
  const isSubmitting = status === "submitting";
  const canSubmit = trimmedMessage.length > 0 && trimmedMessage.length <= MAX_MESSAGE_LENGTH && hasConsented && !isSubmitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setStatus("submitting");
    setResultMessage(null);

    try {
      const response = await fetch("/api/recipe-suggestion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmedMessage }),
      });
      const json = (await response.json().catch(() => null)) as RecipeSuggestionResponse | null;
      const outcome = readResultMessage(json);
      setStatus(outcome.status);
      setResultMessage(outcome.message);
      if (outcome.status === "accepted") setMessage("");
    } catch {
      setStatus("error");
      setResultMessage("Non è stato possibile contattare il server. Controlla la connessione e riprova.");
    }
  }

  return (
    <form className="recipe-suggestion-form" onSubmit={handleSubmit}>
      <div className="recipe-suggestion-field">
        <label htmlFor="recipe-suggestion-input">La tua idea di ricetta</label>
        <textarea
          id="recipe-suggestion-input"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Descrivi un piatto, un ingrediente o una tecnica che vorresti vedere trasformati in una ricetta..."
          rows={6}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={isSubmitting}
        />
        <p className="recipe-suggestion-counter">{message.length} / {MAX_MESSAGE_LENGTH} caratteri</p>
      </div>

      <div className="recipe-suggestion-consent">
        <p>
          Se il testo supera la verifica automatica, verrà salvato <strong>integralmente</strong>, così come lo scrivi,
          in una cartella dedicata del repository pubblico di Danio Cooks su GitHub, per essere valutato manualmente
          dal team. Non viene riassunto né anonimizzato.
        </p>
        <p>
          Non inserire dati personali, sanitari o riservati: il testo è potenzialmente visibile a chiunque. Il controllo
          automatico rifiuta i dati personali che rileva, ma potrebbe non individuarli tutti. Leggi l&apos;
          <Tooltip content="Consulta l'informativa sul trattamento del testo delle proposte di ricetta.">
            <Link href="/privacy#suggerimenti-per-nuove-ricette">informativa privacy</Link>
          </Tooltip>
          {" "}prima di continuare.
        </p>
        <label className="recipe-suggestion-consent-check">
          <input
            type="checkbox"
            checked={hasConsented}
            onChange={(event) => setHasConsented(event.target.checked)}
            disabled={isSubmitting}
          />
          Ho letto e accetto: se la proposta viene accettata, il testo integrale verrà salvato in un repository
          pubblico per revisione umana.
        </label>
      </div>

      {status === "accepted" && (
        <p className="recipe-suggestion-status recipe-suggestion-status-accepted" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>La tua proposta è stata accettata ed è stata inviata al team per una revisione. Potrebbe diventare una nuova ricetta pubblicata, dopo una valutazione manuale.</span>
        </p>
      )}
      {status === "rejected" && (
        <p className="recipe-suggestion-status recipe-suggestion-status-rejected" role="status">
          <Info size={18} aria-hidden="true" />
          <span>{resultMessage}</span>
        </p>
      )}
      {status === "error" && (
        <p className="recipe-suggestion-status recipe-suggestion-status-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{resultMessage}</span>
        </p>
      )}

      <div className="recipe-suggestion-actions">
        <Tooltip content="Invia la proposta per la verifica automatica. Il pulsante si abilita quando scrivi un testo e accetti le condizioni indicate sopra.">
          <button className="recipe-suggestion-submit" type="submit" disabled={!canSubmit}>
            {isSubmitting ? <LoaderCircle className="spin" size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
            {isSubmitting ? "Invio in corso..." : "Invia la proposta"}
          </button>
        </Tooltip>
      </div>
    </form>
  );
}
