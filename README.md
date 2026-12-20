# Vamos 2027

Planner in italiano, pronto per l’uso sul Mac con Node.js 24. I file compilati sono in `dist`. Non occorre installare dipendenze per avviare il planner.

## Piano personale sul Mac

1. Fai doppio clic su **Avvia Vamos 2027.command** oppure esegui `npm run personal` nella cartella del progetto.
2. Apri [Vamos 2027 sul Mac](http://127.0.0.1:3027) se il browser non si apre automaticamente. Lascia aperta la finestra del terminale. Per fermare il programma premi Ctrl+C.
3. Al primo utilizzo scegli un nickname e una password di almeno 8 caratteri. Premi **Crea il piano**. Non esiste una password predefinita. Scegli una password lunga e unica e conservala, perché non è recuperabile.
4. Per rientrare usa **Accedi** nello stesso browser, allo stesso indirizzo, con lo stesso nickname e la stessa password. Per uscire seleziona la tua iniziale, poi **Esci dal profilo**. Ricaricando la pagina si chiude la sessione.

Questa modalità salva gli obiettivi e le note in IndexedDB nel browser, cifrati con AES-GCM e una chiave derivata dalla password con PBKDF2. Il nickname resta visibile. Se cancelli i dati del sito o chiudi una finestra privata puoi perdere il piano. I piani personali non si sincronizzano tra dispositivi, browser o indirizzi diversi. Il PDF è una copia leggibile, non un file di ripristino.

## GitHub Pages

La cartella `dist` contiene la versione personale. Il workflow `.github/workflows/pages.yml` la pubblica su Pages con un push su `main` o un avvio manuale. Un aggiornamento solo sul Mac lascia il sito online invariato. Per provarla usa il comando locale indicato sopra, perché aprire direttamente il file HTML non avvia i moduli del planner.

## Gruppi con server Node.js

Con `npm start` si apre il servizio di gruppo su [http://127.0.0.1:3000](http://127.0.0.1:3000). Crea un gruppo con un PIN di sei cifre oppure scegli **Unisciti** con il codice ricevuto. **Accedi** serve a rientrare. I profili di gruppo sono separati dai piani personali. Il database precedente viene riutilizzato.

Per il funzionamento fra dispositivi serve un server condiviso. GitHub Pages distribuisce solo file statici e non esegue le API dei gruppi.

## Pubblicazione della versione di gruppo

Scegli un servizio che esegua un processo Node.js 24 con **disco persistente**, oppure un server con Docker.

- Carica il progetto con `dist` inclusa. Imposta il comando di avvio `node server.mjs`. Non occorre una fase di compilazione.
- Configura **HTTPS** sul servizio o sul reverse proxy. Imposta `NODE_ENV=production` per attivare i cookie Secure.
- Imposta `DATA_DIR` sulla cartella del disco persistente, per esempio `/data`, scrivibile dall’utente del processo e fuori da `dist`. Mantieni lo stesso disco fra gli aggiornamenti.
- Imposta `HOST=0.0.0.0` se la piattaforma richiede un servizio in ascolto su tutte le interfacce del contenitore. Sul Mac il valore predefinito è `127.0.0.1`. Il server usa `PORT` se fornita, altrimenti 3000.
- Usa una singola istanza. Fai una copia periodica del database con un backup SQLite coerente, oppure arresta l’app e copia l’intera cartella dati. Prima di invitare gli amici prova a riavviare il servizio e controlla che il gruppo di prova sia ancora presente.
- Se usi Docker, il Dockerfile incluso parte dal frontend già compilato. Il volume è `/data` e la porta interna è 3000. Dietro un proxy HTTPS sullo stesso server puoi usare i comandi seguenti.

```sh
docker build -t vamos-2027 .
docker run -d --name vamos --restart unless-stopped -p 127.0.0.1:3000:3000 -v passo-dati:/data vamos-2027
```

## Ingresso e privacy nei gruppi

- Chi crea il gruppo sceglie un nome, un nickname e un PIN di sei cifre. Nella scheda Gruppo trova il codice e il link da condividere. Il codice resta valido e chi lo riceve può entrare. Condividilo solo con le persone invitate.
- Per un nuovo profilo seleziona **Unisciti**. Per rientrare da un altro telefono seleziona **Accedi** e usa codice, nickname e PIN. Il PIN viene conservato come hash scrypt con sale casuale. Non è previsto il recupero automatico. Evita di riutilizzare PIN importanti.
- La sessione dura 60 giorni. Per uscire tocca il cerchio con l’iniziale. Il browser conserva l’ultimo nickname e il codice per il prossimo ingresso, anche dopo l’uscita. Su un dispositivo condiviso usa una finestra privata.
- Nel gruppo si vedono nickname, titoli degli obiettivi e conteggi dei passi. Le singole date, le descrizioni delle tappe e le note sono escluse dal riepilogo condiviso. Restano nel database del gestore, che ha accesso ai dati. Evita informazioni sensibili.
- La vista si aggiorna quando apri Gruppo, al ritorno nella pagina e circa ogni 25 secondi mentre è attiva. In caso di modifiche concorrenti sullo stesso obiettivo l’app segnala il conflitto.
- Il progetto è pensato per un piccolo gruppo di fiducia. Chiunque raggiunga il sito può creare un gruppo separato. Non ci sono funzioni di moderazione, revoca inviti o amministrazione degli utenti.

## Il piano personale

Dopo la registrazione o con **Nuovo obiettivo**, scegli fino a tre aree e una priorità. Scrivi un desiderio o tocca un esempio. Vamos propone un percorso con regole locali basate su parole chiave. Puoi cambiare il tipo di obiettivo suggerito. Con **Più tardi** torni al piano e puoi riprendere da **Nuovo obiettivo** finché resti nella stessa pagina e nello stesso profilo. Le risposte non salvate si perdono al ricaricamento.

- Per le abitudini scegli azione, durata, giorni e fascia oraria. Ogni sessione è un passo. La fascia oraria appare nel testo, anche negli appuntamenti giornalieri esportati.
- Per i traguardi scegli un totale e una scadenza. Ad esempio, 1.200 € in un anno diventano 12 versamenti da 100 €.
- Per gli eventi scegli la data finale e l’inizio dei preparativi. Verifica le tappe suggerite, soprattutto se il tempo disponibile è breve.

Prima del salvataggio puoi ricalibrare durata o quantità, modificare le singole tappe e personalizzare il consiglio nelle note. Dopo 28 giorni, se ci sono passi ancora da fare da oggi in avanti, sulla scheda compare **Revisione**. Conferma il ritmo o modifica le tappe future. Per le sessioni guidate in minuti viene proposta una variazione del 20% arrotondata per eccesso. I passi già completati e le date passate vengono conservati.

### Inserimento manuale

Scegli **Ho già un piano** per usare la procedura breve. Tutte le date devono cadere nel 2027.

- **Evento singolo** per scegliere una data precisa, come una visita a Lisbona.
- **Abitudine** per impostare il primo e l’ultimo impegno settimanale. Con due valori uguali il ritmo resta costante. Le scadenze sono distribuite nel periodo, con l’ultima alla data scelta.
- **Traguardo** per suddividere un totale intero. Per esempio, 12 libri da gennaio a dicembre generano un libro a fine mese. Su periodi più brevi l’app ripartisce il totale tra le settimane.

Controlla il piano proposto. Puoi cambiare manualmente le date e i testi delle tappe, aggiungerne o toglierne e scrivere note per ogni obiettivo. Le modifiche manuali prevalgono sulla proposta iniziale. Il progresso misura la quota di passi spuntati. Anche se hanno quantità differenti, ogni passo ha lo stesso peso. Tocca una barra del grafico per aprire il mese corrispondente.

**PDF** scarica il piano personale con nickname, gruppo, obiettivi, stato, annotazioni e date. Il PDF esclude PIN, codice d’invito e dati degli altri membri. **Esporta calendario** produce un file .ics per il singolo obiettivo con appuntamenti giornalieri. Importalo nel calendario del telefono. È una copia, le modifiche successive restano nell’app. Se importi di nuovo verifica che il calendario non crei doppioni.

## Sviluppo

- `src/main.jsx` contiene le schermate React. `src/style.css` contiene gli stili per smartphone e desktop.
- `src/plan.mjs` calcola le tappe, verifica le date e genera i file .ics. `src/pdf.js` crea il documento nel browser.
- `src/personal.js` apre e salva i piani personali nel browser. Il frontend statico usa questa modalità senza chiamare le API di gruppo.
- `server.mjs` serve i file compilati e gestisce le API e il database SQLite. In locale crea `data/passo.sqlite`.
- `npm ci --include=dev` installa gli strumenti di sviluppo. Esegui `npm run build` dopo aver cambiato il frontend. Riavvia Node dopo le modifiche al server.
- `npm test` controlla il piano e avvia un server locale temporaneo per testare un gruppo di 20 profili. Non modifica il database dell’app.
- Le librerie e il carattere Instrument Sans sono inclusi nella versione compilata. Gli avvisi di licenza sono in `dist/licenze.txt`. La copertina è un’immagine generata per il progetto, descritta in `COPERTINA.md`.
