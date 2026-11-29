import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy | Danio Cooks",
  description: "Informativa privacy di Danio Cooks.",
};

export default function PrivacyPage() {
  return (
    <LegalPage eyebrow="Informazioni legali" title="Informativa privacy" updatedAt="29 novembre 2026">
      <p className="legal-notice"><strong>Da completare prima della pubblicazione commerciale:</strong> inserire nome e cognome o ragione sociale e indirizzo del titolare del trattamento.</p>
      <h2>Titolare e contatti</h2>
      <p>Il titolare del trattamento dei dati personali relativi a Danio Cooks e <strong>[nome e cognome o ragione sociale da inserire]</strong>. Per richieste su privacy, dati personali o assistenza puoi scrivere a <a href="mailto:danio.cooks.info@gmail.com">danio.cooks.info@gmail.com</a>.</p>
      <h2>Dati trattati e finalita</h2>
      <p>Danio Cooks permette di consultare ricette senza creare un account. Il sito non integra attualmente pubblicita, analytics, profilazione o strumenti di session replay.</p>
      <ul>
        <li><strong>Dati tecnici di navigazione:</strong> il provider di hosting puo trattare dati tecnici necessari a erogare e proteggere il servizio, come indirizzo IP, richieste e log di sicurezza.</li>
        <li><strong>Cronologia della chat:</strong> messaggi e risposte vengono salvati localmente nel browser, separati per ricetta. Vengono eliminati automaticamente dopo 10 giorni di inattivita, oppure quando cancelli i dati del sito o la cronologia del browser prima di allora.</li>
        <li><strong>Messaggi alla chat:</strong> quando invii una domanda, trasmettiamo al servizio AI il messaggio, fino a otto messaggi recenti della conversazione e il contenuto della ricetta aperta, per generare la risposta.</li>
      </ul>
      <h2>Base giuridica</h2>
      <p>Il trattamento dei dati tecnici necessari al funzionamento e alla sicurezza del sito si basa sul legittimo interesse del titolare. Prima di usare la chat, ti chiediamo una conferma esplicita dell&apos;inoltro dei contenuti al gateway AI. Non usare la chat per comunicare dati personali, sanitari o altre informazioni riservate.</p>
      <h2>Destinatari e conservazione</h2>
      <p>Il sito e ospitato su Netlify. Le richieste alla chat sono inoltrate a un gateway AI configurato dal titolare. In base alla configurazione dichiarata dal titolare, il gateway non conserva le richieste per finalita proprie; questa informazione deve essere riesaminata se il fornitore o la sua configurazione cambiano.</p>
      <p>Danio Cooks non conserva una cronologia chat nel proprio database. La cronologia locale resta sul tuo dispositivo per un massimo di 10 giorni, salvo tu la elimini prima. I tempi di conservazione dei log tecnici dipendono dalle impostazioni e dai contratti dei fornitori e devono essere verificati dal titolare.</p>
      <h2>Segnali di feedback dalle sessioni chat</h2>
      <p>Per individuare le domande ricorrenti a cui le ricette non permettono ancora di rispondere e per migliorarle, per impostazione predefinita condividiamo con un servizio di analisi il testo delle domande e delle risposte della sessione chat e lo slug della ricetta aperta. Non condividiamo per questa finalita l&apos;indirizzo IP, lo user-agent o altri identificativi diretti.</p>
      <p>Questo trattamento si basa sul legittimo interesse del titolare a migliorare i contenuti del sito e non sostituisce la conferma richiesta per usare la chat. Puoi opporti in qualsiasi momento disattivando la condivisione dall&apos;icona sempre visibile nell&apos;intestazione della chat: la scelta ha effetto immediato sulle sessioni successive a quella in corso.</p>
      <p>Se dall&apos;analisi non emerge alcun segnale utile, o se viene rilevato un possibile rischio per la privacy (ad esempio dati personali nel testo), l&apos;estratto non viene salvato da nessuna parte. Altrimenti, i segnali estratti — sintetizzati e anonimizzati, senza citazioni testuali della conversazione né riferimenti diretti alla sessione o all&apos;utente — vengono scritti in una cartella dedicata del repository pubblico di Danio Cooks su GitHub, per essere valutati manualmente dal team e usati per migliorare i contenuti delle ricette. Trattandosi di un repository pubblico, questi segnali sono potenzialmente visibili a chiunque: per questo il controllo anti dati-personali avviene sempre prima della scrittura, non a posteriori.</p>
      <h2 id="suggerimenti-per-nuove-ricette">Suggerimenti per nuove ricette</h2>
      <p>La funzione &quot;Proponi una ricetta&quot; e diversa dalla chat e dai segnali di feedback descritti sopra: qui il testo che scrivi viene trattato integralmente, non sintetizzato ne anonimizzato. Per usarla ti chiediamo un consenso esplicito e specifico, distinto da quello della chat.</p>
      <p>Il testo che scrivi viene inviato per intero a un gateway AI che lo classifica con un unico compito: verificare se descrive effettivamente un&apos;idea di ricetta di cucina (un piatto, un ingrediente o una tecnica), oppure se va rifiutato perche fuori tema o non pertinente. Il gateway non genera una ricetta e non ti risponde nel merito.</p>
      <p>Se il testo viene accettato dal controllo, viene salvato <strong>integralmente e verbatim</strong> (non riassunto, non anonimizzato) in una cartella dedicata del repository pubblico di Danio Cooks su GitHub, per una revisione manuale del team finalizzata a valutarlo e, se del caso, trasformarlo in una nuova ricetta pubblicata. Se il testo viene rifiutato dal controllo, non viene salvato da nessuna parte.</p>
      <p>Trattandosi di un salvataggio integrale in un repository pubblico, non devi inserire alcun dato personale, sanitario o riservato nel testo della proposta: a differenza dei segnali di feedback della chat, qui non c&apos;e alcuna sintesi o anonimizzazione successiva a proteggerti.</p>
      <h2>I tuoi diritti</h2>
      <p>Nei casi previsti dalla normativa puoi chiedere accesso, rettifica, cancellazione, limitazione, opposizione e portabilita dei dati, scrivendo a <a href="mailto:danio.cooks.info@gmail.com">danio.cooks.info@gmail.com</a>. Hai inoltre diritto di proporre reclamo al Garante per la protezione dei dati personali.</p>
      <h2>Modifiche</h2>
      <p>Questa informativa puo essere aggiornata quando cambiano funzionalita, fornitori o trattamenti. La data di aggiornamento e indicata all&apos;inizio della pagina.</p>
    </LegalPage>
  );
}