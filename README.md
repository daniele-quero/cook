# Danio Cooks

Danio Cooks e' un ricettario in italiano composto da documenti Markdown e da una webapp Next.js per esplorarli. Il repository contiene ricette, guide tecniche e SOP con metadati editoriali, tempi e indicazioni operative.

## 1. Overview e componenti

La struttura principale e':

- [webapp/recipes/](webapp/recipes/): sorgente dei contenuti, con ricette e guide in file `.md`.
- [webapp/](webapp/): applicazione Next.js che legge i Markdown e presenta landing page, ricettario e dettaglio.
- [webapp/src/lib/recipes.ts](webapp/src/lib/recipes.ts): filesystem, front matter e normalizzazione dei dati.
- [webapp/src/app/page.tsx](webapp/src/app/page.tsx): landing page editoriale con presentazione del sito e accesso al ricettario.
- [webapp/src/app/ricettario/page.tsx](webapp/src/app/ricettario/page.tsx): pagina dedicata all'elenco completo delle ricette.
- [webapp/src/components/recipe-browser.tsx](webapp/src/components/recipe-browser.tsx): browser client-side con ricerca e filtro tag.
- [webapp/src/app/recipes/[slug]/page.tsx](webapp/src/app/recipes/[slug]/page.tsx): pagina di dettaglio della ricetta.
- [webapp/src/components/chat-panel.tsx](webapp/src/components/chat-panel.tsx): pannello di chat contestuale per ogni ricetta.
- [webapp/src/app/api/chat/route.ts](webapp/src/app/api/chat/route.ts): endpoint server-side che inoltra le richieste all'AI Gateway.
- [webapp/public/](webapp/public/): asset statici e service worker.
- [netlify.toml](netlify.toml): configurazione del deploy Netlify.
- [AGENTS.md](AGENTS.md): convenzioni editoriali e istruzioni operative.

La webapp non usa un database o un'API per le ricette: i Markdown in `webapp/recipes/` sono la fonte dati.

## 2.1 Modello degli agenti webapp in VS Code

Gli agenti [`Webapp-orchestrator.agent.md`](.github/agents/Webapp-orchestrator.agent.md), [`Webapp-frontend.agent.md`](.github/agents/Webapp-frontend.agent.md) e [`Webapp-backend.agent.md`](.github/agents/Webapp-backend.agent.md) espongono rispettivamente i nomi runtime `gh/webapp/orchestrator`, `gh/webapp/frontend` e `gh/webapp/backend` e non dichiarano un campo `model`: durante il lavoro agentico locale in VS Code usano quindi il modello correntemente selezionato dall'utente nel model picker, anche quando l'orchestratore invoca un subagent. L'orchestratore può invocare solo `gh/webapp/frontend` e `gh/webapp/backend`; agenti con override propri non fanno parte di questo flusso. Non impostare `model` o `handoffs.*.model` in questi file se si vuole mantenere questo comportamento.

## 2.2 Architettura degli agenti e sincronizzazione

Gli agenti sono organizzati nei team `cook`, `webapp` e `ace`. Il campo
`name` dei wrapper è sempre un identificatore completo e case-sensitive:
`gh/<team>/<role>` per GitHub Copilot e `cl/<team>/<role>` per Claude Code,
con `gh/ace/<role>` e `cl/ace/<role>` per gli agenti ACE. Il dettaglio dei
ruoli, delle responsabilità e del workflow non vive nei wrapper:

- [`docs/agent-personas/`](docs/agent-personas/) è la sorgente di verità degli
  agenti operativi;
- [`ace/prompts/`](ace/prompts/) è la sorgente separata di reflector, curator e
  warden;
- [`scripts/agent-registry.json`](scripts/agent-registry.json) definisce
  mapping di nomi, file, modelli, tool e deleghe.

Le description nel registro aiutano a scegliere il ruolo adatto, distinguendo
specialisti culinari, revisione dei chat-traces, sviluppo webapp e fasi ACE.
Sono indicazioni procedurali per la selezione, non garantiscono da sole che
una delega sia corretta o autorizzata.

I wrapper in [`.github/agents/`](.github/agents/) e
[`.claude/agents/`](.claude/agents/) sono generati esclusivamente da
[`scripts/sync-agent-wrappers.js`](scripts/sync-agent-wrappers.js). Dopo ogni
modifica a una sorgente esegui `node scripts/sync-agent-wrappers.js --scope
all`; `--scope ace` è riservato alle sole modifiche in `ace/prompts/`.
[`scripts/copilot-to-claude.js`](scripts/copilot-to-claude.js) e
[`scripts/claude-to-copilot.js`](scripts/claude-to-copilot.js) restano entry
point compatibili ma delegano entrambi allo stesso generatore. Non modificare
mai a mano i wrapper per cambiare comportamento. Gli helper legacy in
`scripts/lib/` non sono generatori alternativi e restano solo per compatibilità.

I wrapper `.github/agents/` usano gli alias condivisi `read`, `search`, `edit`,
`execute`, `agent` e `web` solo dove richiesti dal ruolo. Conservano i tool
specifici necessari, fra cui `vscode/askQuestions` per Local e `ask_user` per
Copilot; i tool di estensioni e MCP sono disponibili solo se presenti nella
sessione. Le liste `agents:` limitano le deleghe nell'harness Local, ma non
costituiscono un vincolo imposto dall'harness Copilot: lì il perimetro delle
deleghe resta un'istruzione dell'agente. Per Claude si usano i tool del
rispettivo runtime, incluso `AskUserQuestion`. I wrapper webapp mantengono il
modello ereditato dal model picker.
Il sync fallisce esplicitamente per sorgenti, nomi, deleghe o tool duplicati e
non risolti. Per verificare la completezza esegui
`node scripts/sync-agent-wrappers.js --check`, ripeti il sync senza modifiche,
controlla `git diff --check` e verifica che ogni voce `agents:` risolva a un
nome presente nel registro. Il ciclo ACE continua separatamente tramite
`retrieval.js`, `gate.js` e `warden`.

## 2.3 Merge delle PR proprie verso master

Le istruzioni condivise in [AGENTS.md](AGENTS.md) e [CLAUDE.md](CLAUDE.md)
richiamano la policy approvata P-025 del [playbook globale](playbooks/_global.md).
Se il task prevede il merge di una PR propria verso `master` e l'unico blocco
è l'approvazione vietata all'autore, l'agente può e deve usare il bypass
amministrativo autorizzato, verificando i permessi e vincolando il merge allo
SHA controllato con `--match-head-commit`. I controlli obbligatori devono essere
superati e non devono esistere altri impedimenti. La policy non autorizza
autoapprovazioni simulate, account alternativi, modifiche alle protezioni o
bypass di altri blocchi; senza i requisiti, l'agente si ferma e segnala il motivo.

## 2. Architettura e flusso dati

```text
webapp/recipes/*.md
    | fs.readFileSync + gray-matter
    v
webapp/src/lib/recipes.ts
    | getAllRecipes()                 | getRecipe(slug)
    v                                  v
app/page.tsx                        app/recipes/[slug]/page.tsx
    |                                  | ReactMarkdown + remark-gfm
    v                                  v
RecipeBrowser (client)              pagina Markdown della ricetta
    | Fuse.js, filtro tag, query URL
    v
Link /recipes/[slug]
```

`recipes.ts` costruisce il percorso con `path.join(process.cwd(), "recipes")`. I comandi della webapp devono essere eseguiti da `webapp/`, dove si trovano direttamente i Markdown. `getAllRecipes()` legge solo i file `.md`, li trasforma in riepiloghi e li ordina per titolo con `localeCompare(..., "it")`. `getRecipe(slug)` risolve `${slug}.md` e restituisce `undefined` se non esiste.

La home esegue `getAllRecipes()` sul server e passa i dati a `RecipeBrowser`. La pagina di dettaglio espone `generateStaticParams()` dagli slug disponibili, cerca la ricetta richiesta e chiama `notFound()` per uno slug inesistente.

Sulle pagine di dettaglio, `ChatPanel` invia domanda, slug e cronologia a `POST /api/chat`. L'endpoint recupera nuovamente la ricetta dal filesystem, costruisce il contesto server-side e inoltra una richiesta streaming a `${AI_GATEWAY_URL}/chat`. Il token resta esclusivamente sul server. La risposta SSE viene passata al browser e mostrata progressivamente nel pannello.

## 3. Formato delle ricette

Il front matter YAML e' opzionale e supporta `title`, `date`, `tags`, `difficulty`, `prep_time` e `cook_time`:

```yaml
---
title: "Cacio e pepe sous-vide"
date: "2026-07-29"
tags:
  - sous-vide
  - pasta
difficulty: "Media"
prep_time: "15 min"
cook_time: "45 min"
---

# Cacio e pepe sous-vide

Descrizione e contenuto della ricetta in Markdown.
```

- `title`: titolo mostrato nell'indice e nel dettaglio.
- `date`: data editoriale, conservata come stringa.
- `tags`: elenco di tag testuali usati anche dal filtro.
- `difficulty`: difficolta' mostrata nel dettaglio.
- `prep_time` e `cook_time`: tempi esposti nel modello come `prepTime` e `cookTime`.

Ogni ricetta deve includere una breve nota editoriale subito dopo il titolo e prima della sezione di preparazione, in questo formato:

```md
<nota editoriale>
[2-4 frasi: da che necessità nasce la ricetta, quale problema risolve e perché questa versione è utile o migliore della variante standard.]
</nota editoriale>
```

Questo aiuta a rendere il contenuto più autorevole e coerente con l'obiettivo editoriale del sito. Quando una ricetta viene richiesta tramite l'orchestratore culinario, il prompt deve includere questo contesto oppure l'agente deve chiedere all'utente le informazioni mancanti prima di delegare la scrittura al writer.

Il parser usa `gray-matter`. Se `title` non e' una stringa, il titolo viene dal primo heading di livello 1 (`# Titolo`); se manca anche quello, viene usato lo slug del file con i trattini trasformati in spazi. Lo slug e' il nome del file senza `.md`: `cacio-e-pepe-sous-vide.md` diventa `/recipes/cacio-e-pepe-sous-vide`.

`tags` viene accettato solo come array e conserva solo elementi stringa. L'estratto viene ricavato dal contenuto, rimuovendo heading e parte della formattazione e limitandolo a 155 caratteri circa.

## 4. Funzionalita' frontend

### Home e ricerca

- La home mostra l'elenco ordinato per titolo.
- La ricerca usa Fuse.js sui campi `title`, `tags` ed `excerpt`.
- Fuse.js usa `threshold: 0.35` e `ignoreLocation: true`.
- `useDeferredValue` mantiene reattiva l'interfaccia mentre cambia la query.
- La query viene letta dall'URL tramite il parametro `q`, per esempio `/?q=pesto`.
- Il filtro tag e' applicato dopo la ricerca e permette un solo tag selezionato alla volta.
- Ogni risultato collega a `/recipes/[slug]`.
- La navigazione mobile e desktop usa la stessa logica di ricerca e link di supporto, con un drawer laterale mobile e una side rail desktop; i pulsanti di ricerca includono un'etichetta accessibile per evitare ambiguita' tra menu e modale di ricerca.
- La pagina `/istruzioni` raccoglie le indicazioni pratiche del sito e i riferimenti di supporto, in modo che FAQ e istruzioni siano sempre raggiungibili o dall'header mobile/drawer o dalla rail desktop.

### Rendering delle ricette

Il contenuto viene renderizzato con `ReactMarkdown` e `remark-gfm`, comprese le tabelle GFM. Le tabelle sono racchiuse in un contenitore con scorrimento orizzontale. I titoli `Sicurezza Alimentare` ricevono la classe CSS `safety-heading`; il primo heading del contenuto viene reso come `h2`, mentre i titoli Markdown `###` restano `h3` e hanno una resa visiva piu' evidente. Nella variante chat la gerarchia viene adattata per non competere con il titolo della modale.
- Le pagine di dettaglio di ricette e guide mostrano, solo quando il documento contiene tabelle, un pulsante flottante che le raggiunge in ordine ciclico. Il pulsante resta sopra quello della chat, senza coprire il controllo dell'assistente.
- La navigazione mobile distingue Home, Ricettario e Guide usando pathname e hash: `#esplora` e `#cerca` attivano Ricettario, mentre `/guides` attiva Guide. Drawer e ricerca mantengono il proprio stato indipendente.
- I controlli e i link principali hanno tooltip in italiano accessibili tramite hover o focus dopo circa 1,5 secondi; su touch si attivano con una pressione prolungata. Il tooltip non usa il solo attributo `title`, non intercetta il click e descrive anche i controlli disabilitati.
- La tabella dei profili dell'[uovo sous-vide](webapp/recipes/uovo-sous-vide.md), marcata con `<!-- recalc-table: sous-vide-egg-profiles -->`, e' resa dal calcolatore `SousVideEggCalculator`. Con peso (45-75 g) e temperatura iniziale (0-8 °C; default 60 g e 3 °C) ricalcola ogni finestra in minuti:secondi come `t = t_rif · (m/60)^p · e^(q·(5 − T0))`, dove `t_rif` e' il centro della finestra di tabella (riferita a 60 g e 5 °C) e l'ampiezza resta invariata, cosi' il profilo ⭐ conserva la finestra di 10 s. Fuori dai limiti mostra i tempi di tabella. I coefficienti `p` e `q` di ciascun profilo derivano dal modello termico a due strati tuorlo/albume in `webapp/scripts/egg-model/sous-vide-egg-model.mjs`: `node scripts/egg-model/sous-vide-egg-model.mjs`, eseguito da `webapp/`, li ricalcola dopo un cambio di ancoraggio o di profilo. Solo il profilo 1 pastorizza il tuorlo; i profili 2-5 mostrano sempre un avviso dedicato.

### Chat AI sulla ricetta

- Ogni pagina `/recipes/[slug]` include il pulsante che apre l'assistente contestuale alla ricetta visualizzata.
- L'assistente risponde in italiano e usa il Markdown della ricetta come fonte primaria per ingredienti, dosi, strumenti, passaggi, tempi e temperature.
- Le conversazioni sono salvate nel `localStorage` del browser, separate per slug della ricetta; non sono archiviate dal repository o in un database applicativo.
- Le risposte sono ricevute in streaming dal gateway, appaiono progressivamente nell'interfaccia e sono renderizzate come Markdown nella modale chat.
- Se l'invio di un messaggio utente fallisce, la stessa bolla mostra uno stato di errore con pulsante di retry; un retry riuscito riusa quella bolla invece di crearne una nuova.
- L'endpoint accetta messaggi fino a 4.000 caratteri, filtra la cronologia e limita il Markdown inviato al modello a 18.000 caratteri.
- Il prompt server-side chiede inoltre di mantenere la risposta intorno a 1.600 caratteri; se serve piu spazio, il modello deve prima chiudere una risposta completa e poi proporre `Vuoi che continui con <argomento successivo>?`.
- Le istruzioni server-side richiedono cautela su sicurezza alimentare, conservazione, allergeni e cotture a bassa temperatura: il modello deve distinguere le informazioni presenti nella ricetta dalle indicazioni generali e dichiarare i limiti del contesto.
- Alla chiusura della chat il client prova a sintetizzare i messaggi non ancora analizzati via `POST /api/complete`; in caso di errore, effettua fino a 3 retry aggiuntivi distanziati di 15 secondi e interrompe il ciclo al primo successo.

### Proposte di nuove ricette

La pagina `/suggerisci-ricetta` invia a `POST /api/recipe-suggestion` un testo di massimo 2.000 caratteri, dopo un consenso dedicato. Un controllo locale rifiuta le proposte nelle quali rileva indirizzi email o numeri telefonici, prima dell'invio al gateway AI; il modello verifica la pertinenza culinaria e segnala ulteriori possibili dati personali o riservati. Le proposte segnalate sono rifiutate senza essere scritte su GitHub. I controlli possono non individuare tutti i dati personali: il testo accettato viene salvato integralmente, senza anonimizzazione, in una PR del repository pubblico per la revisione umana.

Il gateway richiede `AI_GATEWAY_URL` e `AI_GATEWAY_TOKEN`; il salvataggio richiede anche `GITHUB_CONTENT_PAT` e `GITHUB_CONTENT_REPO`. Una proposta viene dichiarata accettata solo dopo la creazione della PR. Per una proposta idonea, la configurazione mancante produce una risposta `503`; se la pubblicazione fallisce, la risposta è `502`.

### Chat-traces editoriali

- Con la condivisione sessioni attiva, `POST /api/complete` puo scrivere JSON sotto [webapp/recipes/chat-traces/](webapp/recipes/chat-traces/) per trasformare le conversazioni in segnali editoriali riusabili.
- Per ogni trace persistibile crea un branch `chat-traces/<data>/<slug>-<id>` e una PR verso il branch predefinito del repository: non scrive direttamente su `master`. La risposta e' `200` solo dopo l'apertura della PR; un revisore deve approvarla e integrarla prima che il trace sia disponibile nel branch principale per la revisione agentica.
- I file usano `schema_version: "2"` e includono `recipe_slug`, `date_bucket`, `has_pii_risk`, `redaction_notes` e `signals`.
- Ogni signal espone:
  - `gap_type`: tipo di lacuna (`missing_info`, `ambiguous_info`, `conflicting_info`, `not_a_gap`);
  - `answer_source`: se la risposta era gia' nella ricetta, richiedeva conoscenza generale o restava insufficiente;
  - `confidence`: numero tra `0` e `1` che esprime quanta evidenza c'e' nel trascritto e nella ricetta per quel topic;
  - `recipe_scope`: descrive se il signal e' direttamente utile alla ricetta corrente (`current_recipe`) oppure se ha valore applicativo piu' generale per ricette future (`new_recipe`);
  - `origin`: oggetto con `source` (`user` oppure `assistant`) e `model`, utile per distinguere topic emersi dalle domande utente da topic suggeriti dalle risposte del modello.
- I signal `not_a_gap` restano nella risposta HTTP per debug, ma non vengono persistiti nei file GitHub.

### Revisione agentica dei chat-traces

L'agente `gh/cook/signals-reviewer` / `cl/cook/signals-reviewer` (prompt `/review-chat-signals`) legge i chat-traces non ancora processati, li valuta con i sub-agenti culinari pertinenti e decide se modificare una ricetta esistente o crearne una nuova ispirata ad essa. E' una funzionalità del team Cook, non del ciclo ACE: agisce solo sul contenuto delle ricette. Ogni segnale puo' essere scartato (bassa confidence, non azionabile, rischio di alterare contenuti di sicurezza senza fonte solida) e ogni esecuzione produce un log in `webapp/recipes/chat-traces/reviews/`; i trace valutati vengono spostati in `webapp/recipes/chat-traces/processed/<date_bucket>/` tramite gli script deterministici in `webapp/scripts/chat-signals/`.

Un batch di 68 segnali su 30 trace puo' produrre decisioni intermedie (`not_applied`, `needs_human_review`) oltre a quelle gia' applicate: una sessione successiva puo' applicare solo i segnali `not_applied` davvero pubblicabili senza test di cucina o decisioni editoriali irrisolte (es. note pratiche di adattamento tempi/quantita' al microonde, principi di scaling e verifica cottura sous-vide, correzioni terminologiche, tecniche standard a valle di un prodotto gia' pastorizzato), rinviando alla coda umana sia i segnali gia' marcati `needs_human_review` (tipicamente a contatto con temperature, pH, conservazione o patogeni) sia i segnali `not_applied` che, a verifica, risultano dipendere da un test di cucina non ancora eseguito o da una decisione editoriale aperta (es. una variante ancora da validare in cucina). Ogni esecuzione di questo tipo produce un nuovo file di log in `webapp/recipes/chat-traces/reviews/` senza sovrascrivere i log precedenti.

Nella [maionese con frullatore a immersione](webapp/recipes/maionese-frullatore-immersione.md) sono obbligatorie uova gia' pastorizzate, anche per il recupero di un'emulsione rotta. La variante personale con olio caldo e' distinta dal metodo base: temperature riferite e riuscita dell'emulsione non costituiscono una validazione della pastorizzazione.

La ricetta [Congee di farine in cuociriso](webapp/recipes/congee-farine-cuociriso.md), collegata al congee di cereali in chicchi, confronta sei farine partendo da acqua e farina premiscelate. E' sperimentale: rapporti d'acqua stimati, sorveglianza e mescolamento manuale, compatibilita' da verificare sul manuale del cuociriso e nessuna validazione microbiologica del ciclo o della conservazione.

### PWA e disponibilita' offline

Il layout configura metadati, icone e il riferimento al manifest e include `PwaRegistrar`. Il componente registra `/sw.js` **solo quando `NODE_ENV` e' `production`** e quando il browser supporta i service worker; in sviluppo non effettua la registrazione. Il service worker mantiene una cache dell'app shell e usa una strategia network-first per le navigazioni, con fallback alla cache quando la rete non e' disponibile. Questo abilita un comportamento offline limitato alle risorse e alle navigazioni gia' messe in cache, non una sincronizzazione completa dei contenuti.

Il layout imposta inoltre `lang="it"`, i metadati applicativi di Danio Cooks e i font Google Libre Caslon Text e Plus Jakarta Sans.

## 5. Stack e dipendenze

- Next.js `16.2.12` con App Router.
- React e React DOM `19.2.4`.
- TypeScript `^5`.
- `gray-matter` per il front matter YAML.
- `fuse.js` per la ricerca fuzzy lato client.
- `react-markdown` e `remark-gfm` per il rendering Markdown/GFM.
- `lucide-react` per le icone.
- ESLint e `eslint-config-next` per il linting.
- Tailwind CSS 4 e `@tailwindcss/postcss` per lo styling.
- `@netlify/plugin-nextjs` per l'integrazione Netlify.

In [webapp/next.config.ts](webapp/next.config.ts) il root di Turbopack e' impostato esplicitamente sulla directory `webapp`.

## 6. Prerequisiti e sviluppo locale

Prerequisiti:

- Node.js 24, coerente con la configurazione Netlify.
- npm.
- Una directory `recipes/` popolata con file Markdown validi.

I comandi vanno eseguiti dalla directory `webapp`, non dalla root, perche' il loader costruisce il percorso a partire da `process.cwd()`:

```bash
cd webapp
npm install
npm run dev
```

Per lint, build e avvio in produzione:

```bash
cd webapp
npm run lint
npm run build
npm run start
```

`npm run start` richiede un build completato con successo. Il comando `build` deve poter leggere `../recipes` rispetto a `webapp`; se la directory e' vuota o non raggiungibile, l'indice e la generazione delle pagine possono fallire o risultare privi di contenuti.

## 7. Deploy su Netlify

Il file [netlify.toml](netlify.toml) configura base `webapp`, comando `npm run build`, publish `.next`, plugin `@netlify/plugin-nextjs` e Node `24`. La build deve avere accesso ai contenuti in `recipes/`, letti dal filesystem durante la build.

La chat AI richiede queste variabili d'ambiente sia in locale sia su Netlify:

- `AI_GATEWAY_URL`: URL base del gateway, senza dover includere il percorso `/chat`.
- `AI_GATEWAY_TOKEN`: token Bearer usato esclusivamente dall'endpoint server-side.

In assenza di una delle due variabili, `POST /api/chat` restituisce `503` e la UI mostra che la chat non e' configurata. Non inserire valori reali nel README, nel codice o nei file versionati; il token non deve mai essere una variabile `NEXT_PUBLIC_*`.

## 8. Manutenzione e troubleshooting

### Ricetta non visibile

Controllare che il file sia direttamente in `recipes/`, abbia estensione `.md` e sia raggiungibile da `webapp/../recipes`. Il loader ignora ogni altro tipo di file. Dopo modifiche locali, riavviare il server se il contenuto non viene ricaricato.

### Metadati non letti

Verificare la sintassi YAML, i nomi esatti (`prep_time` e `cook_time`, non camelCase) e i tipi. `tags` deve essere un array; valori non stringa vengono ignorati. Se `title` non e' una stringa, controllare il primo `#` oppure il nome del file, che diventera' il fallback.

### Slug o link non funzionante

Lo slug coincide con il nome del file senza `.md`: `/recipes/nome-file` richiede `recipes/nome-file.md`. Il valore deve corrispondere a maiuscole, minuscole e trattini del file; uno slug non trovato porta a `notFound()`.

### Build o deploy falliti

Eseguire i comandi da `webapp`, verificare `npm install`, Node 24, la presenza di `recipes/` nel checkout e `base = "webapp"` su Netlify. Per problemi Markdown, provare prima un file minimo con front matter valido e testo semplice, poi aggiungere tabelle o GFM.

### Chat AI non disponibile

Verificare che `AI_GATEWAY_URL` e `AI_GATEWAY_TOKEN` siano configurate nel processo che esegue Next.js o nelle variabili d'ambiente di Netlify, quindi effettuare un nuovo deploy o riavviare il server locale. Un `502` indica che il gateway non e' raggiungibile; lo status restituito dal gateway segnala invece un errore a monte. Non esporre il token nel browser per diagnosticare il problema.

## 9. Convenzioni editoriali e sicurezza

I contenuti sono mantenuti in italiano. Usare nomi file sintetici e descrittivi, preferibilmente minuscoli e con parole separate da trattini; mantenere front matter coerente e sezioni leggibili. Quando una spiegazione esiste gia', preferire un link invece di duplicarla.

Le sezioni `Sicurezza Alimentare` devono rimanere intatte. Ogni modifica a temperature, tempi, pH, conservazione, allergeni, contaminazione o altre raccomandazioni di sicurezza richiede revisione e approvazione umana esplicita. Per i dettagli consultare [AGENTS.md](AGENTS.md).

## 10. Licenza

Nel repository non e' presente una licenza dedicata.
