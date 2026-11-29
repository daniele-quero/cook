import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RecipeSuggestionForm } from "@/components/recipe-suggestion-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Tooltip } from "@/components/tooltip";

export const metadata: Metadata = {
  title: "Proponi una ricetta | Danio Cooks",
  description: "Proponi un'idea di ricetta: viene verificata da un guardrail AI e, se pertinente, salvata per una revisione umana.",
};

export default function SuggerisciRicettaPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <Tooltip content="Torna alla pagina principale e all'elenco del ricettario.">
          <Link className="back-link" href="/">
            <ArrowLeft size={16} aria-hidden="true" />
            Torna al ricettario
          </Link>
        </Tooltip>
        <header className="legal-page-heading">
          <p className="eyebrow">Partecipa</p>
          <h1>Proponi una ricetta</h1>
          <p>Aggiornata il 29 novembre 2026.</p>
        </header>
        <article className="legal-content">
          <p>
            Hai in mente un piatto, un ingrediente o una tecnica che non trovi ancora nel ricettario? Descrivilo qui
            sotto con parole tue. Non otterrai una ricetta generata al momento: il testo viene prima verificato da un
            guardrail automatico che ne verifica la pertinenza e segnala eventuali dati personali. Se supera i
            controlli, viene salvato per essere valutato manualmente dal team, che potrà trasformarlo in una nuova
            ricetta pubblicata su Danio Cooks.
          </p>
          <p>
            Se il testo è fuori tema o contiene dati personali rilevati dai controlli, non viene scritto nel
            repository: ricevi un messaggio e puoi riprovare. I controlli non individuano necessariamente tutti i dati
            personali, quindi non inserirli nella proposta.
          </p>
          <RecipeSuggestionForm />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
