# Belluzzi Calendar

**Consegna 1 – Prototipo funzionante**

Istituto Belluzzi da Vinci, a.s. 2026/2027

Una circolare può riportare sia la data di pubblicazione sia quella dell'incontro. Il prototipo legge il file nel browser, propone i dati più probabili e attende la conferma del docente prima di creare l'evento.

## Avvio

Usare Node.js 24 LTS con npm. Aprire il terminale nella cartella che contiene `package.json`.

```powershell
npm ci
npm run dev
```

Aprire [localhost:3000](http://localhost:3000) o la porta indicata nel terminale. Si può usare il calendario locale senza configurare nessuna chiave. Il comando di avvio copia automaticamente il worker di PDF.js dalle dipendenze in `public`.

## Dimostrazione in un minuto

1. Disattivare **Dati di esempio** per vedere il calendario vuoto al primo avvio. Il selettore nasconde soltanto gli esempi.
2. Premere **Prova esempio**. Il programma legge davvero il PDF dimostrativo. Per mostrare il caricamento manuale si può anche trascinare un file della cartella `public/esempi` nell'area di importazione.
3. Espandere **Testo estratto**. La circolare è datata 12 gennaio 2027, ma il collegio è convocato per il **18 gennaio 2027**, dalle **14:30 alle 16:00**, in **Aula Magna**. Selezionare il 18 e premere **Salva evento**.
4. Il calendario si sposta su gennaio. Aprire l'evento, cambiare l'aula e salvare. Nella scheda dell'evento sono disponibili l'esportazione .ics e, in modalità locale, un link per creare una copia su Google. Confermare la copia su Google per salvarla.
5. Cercare «Collegio» nella pagina **Ricerca**. Riaprire l'evento e usare il cestino per eliminarlo, confermando l'operazione.

| File dimostrativo | Data dell'evento | Orario | Luogo |
| --- | --- | --- | --- |
| [Collegio-docenti.pdf](public/esempi/Collegio-docenti.pdf) | 18/01/2027 | 14:30–16:00 | Aula Magna |
| [Laboratorio.docx](public/esempi/Laboratorio.docx) | 22/01/2027 | 09:00–11:30 | Laboratorio 3 |
| [Riunione.png](public/esempi/Riunione.png) | 15/01/2027 | 15:00–16:30 | Aula Magna |

I tre file sono esempi fittizi. È possibile caricare anche un file TXT o JPG, oppure incollare il testo di un messaggio. Per modificare la trascrizione aprire **Testo estratto**, correggere e premere **Rianalizza testo** prima di modificare gli altri campi.

## Come funziona

- **Interfaccia** — Next.js App Router, React, CSS, icone Lucide e carattere DM Sans locale. Viste Mese, Giorno e Agenda. I pulsanti della legenda filtrano per categoria.
- **Documenti** — `src/lib/documents.js` usa PDF.js e Mammoth per estrarre testo semplice. Sono ammessi file fino a 10 MB, PDF fino a 20 pagine e immagini fino a 12 megapixel. I documenti restano in memoria nella scheda corrente, al massimo 15. Il ricaricamento chiude la sessione dei documenti.
- **Immagini** — `src/lib/ocr.js` individua righe e caratteri e confronta i pixel con quelli dei caratteri disegnati dal browser. Nessun modello addestrato, servizio AI o invio di documenti. È una funzione sperimentale per testo stampato nitido, orizzontale, scuro su fondo chiaro. Foto storte, grafie, scansioni e tabelle complesse possono richiedere la correzione manuale. Un DOCX contenente soltanto immagini richiede una versione testuale.
- **Parsing** — `src/lib/parser.mjs` usa espressioni regolari e regole sul contesto. Dà priorità a formule come «è convocato per» e segnala le date multiple. L'anno mancante è stimato e segnalato. Un import produce una proposta per volta. Per una seconda data riaprire la stessa circolare nella pagina Circolari, selezionare la data e controllare i campi.
- **Calendario** — `src/components/Workspace.js` coordina le operazioni. Senza Google, il browser conserva gli appuntamenti in localStorage. Non c'è un database dell'applicazione. I dati locali sono visibili nello stesso profilo del browser. Per una prova in classe usare documenti fittizi. Gli eventi sono giornalieri o interni a una singola giornata.
- **Controlli** — Il salvataggio richiede titolo, data e orari coerenti o l'opzione Tutto il giorno. Il controllo duplicati confronta titolo, data e inizio con gli eventi caricati. Gli esempi non vengono inviati a Google.

## Google Calendar facoltativo

**Senza credenziali** si può esportare un evento locale in formato .ics oppure usare **Apri una copia in Google Calendar**. Il collegamento passa titolo, luogo e orario a Google tramite URL. Le due copie restano indipendenti.

**Per il salvataggio diretto dopo la conferma** usare Google Identity Services e l'API Calendar. Il prototipo usa il flusso OAuth per browser con token temporaneo e non richiede un client secret.

1. In [Google Cloud Console](https://console.cloud.google.com/) abilitare Google Calendar API nel progetto, configurare il consenso e, se necessario, aggiungere l'account di prova tra gli utenti di test.
2. Creare un client OAuth di tipo applicazione web. Aggiungere `http://localhost:3000` alle origini JavaScript autorizzate. Usare l'origine effettiva se la porta cambia.
3. Copiare `.env.example` in `.env.local` senza sovrascrivere eventuali segreti già presenti. Impostare `NEXT_PUBLIC_GOOGLE_CLIENT_ID` con l'ID pubblico del client. Lasciare `NEXT_PUBLIC_GOOGLE_CALENDAR_ID=primary` per il calendario principale oppure indicare un calendario condiviso su cui l'account ha i permessi necessari. Le variabili NEXT_PUBLIC sono visibili nel browser. Non inserire mai password, segreti o token.
4. Riavviare Next.js, aprire **Impostazioni**, premere **Collega Google Calendar** e concedere l'accesso. Verificare che in alto compaia Google Calendar. Ora il pulsante di conferma indica **Salva su Google**.
5. Il calendario mostra gli eventi che iniziano nel periodo visualizzato. Usare **Aggiorna** per rileggerli. Gli appuntamenti esterni, ricorrenti e di più giorni sono in sola lettura. Sono modificabili gli eventi singoli creati dall'app e contrassegnati per l'utente. Il fuso orario è Europe/Rome.

Il permesso richiesto è `https://www.googleapis.com/auth/calendar.events`. Il token resta in memoria. Dopo il ricaricamento della pagina si torna alla modalità locale. Alla scadenza del token ricollegarsi. Il codice in `src/lib/google.mjs` esegue le richieste dal browser. Nessun token è salvato nello ZIP o nel repository.

Documentazione di riferimento per [OAuth nel browser](https://developers.google.com/identity/oauth2/web/guides/use-token-model) e [inserimento eventi](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert).

## Verifiche e PWA

```powershell
npm test
npm run lint
npm run build
npm start
```

I test in `tests/calendar.test.mjs` controllano date, orari, casi ambigui, duplicati, esportazione e API Google simulate. Non modificano calendari reali. Per la prova con un account reale usare un calendario di test.

Il service worker è attivo nella build di produzione. Avviare `npm start` dopo la build, visitare la home su localhost e ricaricarla senza rete per vedere l'agenda locale in sola lettura. L'installazione dipende dal browser. La pubblicazione online, la validazione sulla piattaforma scolastica e le prove con gli account dell'istituto restano attività successive.
