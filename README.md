# Passo · Obiettivi 2027

Planner in italiano per un piccolo gruppo di amici. Il progetto include l’interfaccia già compilata, il server, i sorgenti e i test. Per farlo funzionare basta Node.js 24. Non servono chiavi API, un account esterno o un servizio database separato.

## Prova sul Mac

1. Apri un terminale nella cartella che contiene questo file.
2. Controlla la versione con `node -v`. Usa Node.js 24.
3. Esegui `npm start` e apri [Passo sul tuo computer](http://127.0.0.1:3000).
4. Premi la freccia sulla foto per esplorare l’esempio senza registrarti. Per provare il gruppo, crea un profilo e apri il link d’invito in una finestra privata. Per arrestare il server premi Ctrl+C.

Il comando avvia la versione già pronta in `dist`. Il server gestisce i profili anche durante le prove locali. Per tenere separati i dati di prova puoi avviarlo con `DATA_DIR=./prove npm start`. Evita di caricare online la cartella di prova.

## Pubblicazione a cura tua

Scegli un servizio che esegua un processo Node.js 24 con **disco persistente**, oppure un server con Docker. L’app usa percorsi assoluti alla radice del dominio. Un hosting esclusivamente statico non esegue le API dei gruppi.

- Carica il progetto con `dist` inclusa. Imposta il comando di avvio `node server.mjs`. Non occorre una fase di compilazione.
- Configura **HTTPS** sul servizio o sul reverse proxy. Imposta `NODE_ENV=production` per attivare i cookie Secure.
- Imposta `DATA_DIR` sulla cartella del disco persistente, per esempio `/data`, scrivibile dall’utente del processo e fuori da `dist`. Mantieni lo stesso disco fra gli aggiornamenti.
- Imposta `HOST=0.0.0.0` se la piattaforma richiede un servizio in ascolto su tutte le interfacce del contenitore. Sul Mac il valore predefinito è `127.0.0.1`. Il server usa `PORT` se fornita, altrimenti 3000.
- Usa una singola istanza. Fai una copia periodica del database con un backup SQLite coerente, oppure arresta l’app e copia l’intera cartella dati. Prima di invitare gli amici prova a riavviare il servizio e controlla che il gruppo di prova sia ancora presente.
- Se usi Docker, il Dockerfile incluso parte dal frontend già compilato. Il volume è `/data` e la porta interna è 3000. Dietro un proxy HTTPS sullo stesso server puoi usare i comandi seguenti.

```sh
docker build -t passo-2027 .
docker run -d --name passo --restart unless-stopped -p 127.0.0.1:3000:3000 -v passo-dati:/data passo-2027
```

## Ingresso e privacy

- Chi crea il gruppo sceglie un nome, un nickname e un PIN di sei cifre. Nella scheda Gruppo trova il codice e il link da condividere. Il codice resta valido e chi lo riceve può entrare. Condividilo solo con le persone invitate.
- Per un nuovo profilo seleziona **Unisciti**. Per rientrare da un altro telefono seleziona **Accedi** e usa codice, nickname e PIN. Il PIN viene conservato come hash scrypt con sale casuale. Non è previsto il recupero automatico. Evita di riutilizzare PIN importanti.
- La sessione dura 60 giorni. Per uscire tocca il cerchio con l’iniziale. Il browser conserva l’ultimo nickname e il codice per il prossimo ingresso, anche dopo l’uscita. Su un dispositivo condiviso usa una finestra privata.
- Nel gruppo si vedono nickname, titoli degli obiettivi e conteggi dei passi. Le singole date, le descrizioni delle tappe e le note sono escluse dal riepilogo condiviso. Restano nel database del gestore, che ha accesso ai dati. Evita informazioni sensibili.
- La vista si aggiorna quando apri Gruppo, al ritorno nella pagina e circa ogni 25 secondi mentre è attiva. In caso di modifiche concorrenti sullo stesso obiettivo l’app segnala il conflitto.
- Il progetto è pensato per un piccolo gruppo di fiducia. Chiunque raggiunga il sito può creare un gruppo separato. Non ci sono funzioni di moderazione, revoca inviti o amministrazione degli utenti.

## Il piano personale

Il questionario propone un piano con regole locali. Le date devono cadere nel 2027. Seleziona un esempio per precompilare i campi oppure scrivi il tuo obiettivo.

- **Evento singolo** per scegliere una data precisa, come una visita a Lisbona.
- **Abitudine** per impostare il primo e l’ultimo impegno settimanale. Con due valori uguali il ritmo resta costante. Le scadenze sono distribuite nel periodo, con l’ultima alla data scelta.
- **Traguardo** per suddividere un totale intero. Per esempio, 12 libri da gennaio a dicembre generano un libro a fine mese. Su periodi più brevi l’app ripartisce il totale tra le settimane.

Controlla il piano proposto. Puoi cambiare manualmente le date e i testi delle tappe, aggiungerne o toglierne e scrivere note per ogni obiettivo. Le modifiche manuali prevalgono sulla proposta iniziale. Il progresso misura la quota di passi spuntati. Anche se hanno quantità differenti, ogni passo ha lo stesso peso. Tocca una barra del grafico per aprire il mese corrispondente.

**PDF** scarica il piano personale con nickname, gruppo, obiettivi, stato, annotazioni e date. Il PDF esclude PIN, codice d’invito e dati degli altri membri. **Esporta calendario** produce un file .ics per il singolo obiettivo con appuntamenti giornalieri. Importalo nel calendario del telefono. È una copia, le modifiche successive restano nell’app. Se importi di nuovo verifica che il calendario non crei doppioni.

## Sviluppo

- `src/main.jsx` contiene le schermate React. `src/style.css` contiene gli stili per smartphone e desktop.
- `src/plan.mjs` calcola le tappe, verifica le date e genera i file .ics. `src/pdf.js` crea il documento nel browser.
- `server.mjs` serve i file compilati e gestisce le API e il database SQLite. In locale crea `data/passo.sqlite`.
- `npm ci --include=dev` installa gli strumenti di sviluppo. Esegui `npm run build` dopo aver cambiato il frontend. Riavvia Node dopo le modifiche al server.
- `npm test` controlla il piano e avvia un server locale temporaneo per testare un gruppo di 20 profili. Non modifica il database dell’app.
- Le librerie e il carattere Instrument Sans sono inclusi nella versione compilata. Gli avvisi di licenza sono in `dist/licenze.txt`. La copertina è un’immagine generata per il progetto, descritta in `COPERTINA.md`.
