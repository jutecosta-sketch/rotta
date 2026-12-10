# Rotta

App personale per tracciare sonno, dieta, allenamento, cervicale, tempo schermo, priorità ed energia.
Nessun server, nessun account: **i dati restano solo sul telefono**.

## Il Coach

Funziona a regole, tutto sul telefono: niente AI e niente servizi esterni.

- **Focus di oggi** (in cima alla home): un solo messaggio, scelto in quest'ordine: streak cervicale senza jolly,
  corpo libero a rischio, sonno, dieta, schermo, calcio, priorità del mattino (prima delle 12), rinforzo positivo.
  L'area focus della settimana guadagna posizioni. Il pasto libero non genera mai avvisi.
- **Giorni di calcio** (Impostazioni, facoltativi): nei giorni di calcio e in quelli successivi il coach non
  propone corpo libero, se restano altri giorni sufficienti.
- **Cosa ho scoperto** (Statistiche): dopo 14 giorni, confronti tra gruppi di almeno 5 giorni ciascuno.
  Sono osservazioni, non dimostrano cause.
- **Revisione** (domenica dalle 18 a tutto lunedì): riepilogo, girovita e peso, area focus e proposte.
  Fai prima il check-in di domenica: alla conferma il riepilogo viene salvato così com'è.
- **Proposte sugli obiettivi:** dopo 3 settimane ad almeno il 90% (alza) o sotto il 40% (abbassa), a passi di
  15 minuti o di 1. Mai per dieta e calcio, mai applicate senza conferma, e valide dal lunedì successivo.

Dove modificare il Coach (`src/dominio/coach`):

| File | Cosa contiene |
|---|---|
| `regole.ts` | un elemento per regola: condizione, priorità, testi |
| `scoperte.ts` | confronti e soglie (`SOGLIE`) |
| `adattamento.ts` | soglie e passi delle proposte (`ADATTAMENTO`) |
| `revisione.ts` | riepilogo settimanale |
| `fixture.ts` | settimane di esempio per i test |

## Gioco, routine e focus

- **XP e livelli** (barra in home → Bacheca): contano anche i giorni passati. Gli XP registrati non vengono mai
  tolti. Valori e nomi dei livelli sono in `src/dominio/gioco/config.ts`.
- **Badge:** 20, ognuno sbloccabile una volta. Si aggiungono in `src/dominio/gioco/badge.ts`.
- **Sfide:** il lunedì o il martedì in home scegli una delle tre proposte (o nessuna). Alcune aggiungono una
  domanda sì/no al check-in, solo per quella settimana. Elenco in `src/dominio/gioco/sfide.ts`.
- **Routine guidata:** pulsante in home; esercizi e ordine in Opzioni. La lista iniziale è solo un esempio:
  adattala alle indicazioni del tuo fisioterapista e fermati se un esercizio fa male. Alla fine segna da sola
  il check-in di oggi.
- **Record:** il massimo di ripetizioni si inserisce con le misure settimanali.
- **Timer focus:** resta preciso anche chiudendo l'app, perché si calcola dall'orario di inizio. Suono e
  vibrazione arrivano **solo ad app aperta**: non ci sono notifiche ad app chiusa.

## Aggiornare l'app

1. Sul telefono: **Opzioni → Esporta backup**.
2. In GitHub Desktop: **Commit to main**, poi **Push origin**.
3. Il sito si aggiorna da solo. Per l'APK scarica il nuovo `rotta.apk` dalle Release e installalo sopra.

## 1. Avviarla sul computer

Serve [Node.js](https://nodejs.org) 24 o più recente. In PowerShell, dentro la cartella `rotta`:

```powershell
npm install
```

```powershell
npm run dev
```

Apri l'indirizzo che compare (di solito http://localhost:5173/rotta/).

Altri comandi: `npm test` (test dei calcoli), `npm run build` (versione finale).

## 2. Pubblicarla su GitHub con GitHub Desktop

1. In GitHub Desktop: **File → Add local repository…** e scegli la cartella `rotta`.
2. In basso a sinistra scrivi un messaggio (es. `Prima versione`) e premi **Commit to main**.
3. Premi **Publish repository**. Nome: `rotta`. **Togli la spunta a "Keep this code private"**:
   con un account gratuito GitHub Pages richiede un repository pubblico (si vede il codice, non i tuoi dati).
4. Sul sito del repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. Scheda **Actions → Pubblica su GitHub Pages**. Se la prima esecuzione è fallita (Pages non era ancora
   attivo), aprila e premi **Re-run all jobs**.
6. L'app sarà su `https://TUO-UTENTE.github.io/rotta/`.

Ogni volta che fai commit e **Push origin**, il sito e l'APK vengono ricreati da soli.

## 3. Chiave di firma dell'APK (una volta sola)

Android aggiorna un'app solo se il nuovo APK è firmato con la stessa chiave. La chiave è nella cartella
`rotta-chiave`, **accanto** a `rotta` (non dentro).

> ⚠️ Non metterla mai nel repository e conservane una copia altrove (chiavetta o cloud privato).
> Se la perdi, per aggiornare l'app dovrai disinstallarla, e con lei i dati (esporta prima un backup).

Sul sito del repository: **Settings → Secrets and variables → Actions → New repository secret**,
e crea questi due segreti:

| Nome | Valore (contenuto del file) |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `rotta-chiave\rotta.p12.base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | `rotta-chiave\password.txt` |

Per copiare un file negli appunti, dalla cartella `rotta`:

```powershell
Get-Content ..\rotta-chiave\rotta.p12.base64.txt -Raw | Set-Clipboard
```

```powershell
Get-Content ..\rotta-chiave\password.txt -Raw | Set-Clipboard
```

Poi **Actions → Crea APK Android → Run workflow**.

## 4. Installare l'APK sul telefono

1. Dal telefono apri `https://github.com/TUO-UTENTE/rotta/releases`.
2. Nella release più recente scarica **`rotta.apk`**.
3. Aprilo e consenti l'installazione da questa origine quando Android lo chiede.

Se il file si chiama `rotta-prova.apk`, i segreti del punto 3 mancano: non usarlo per i tuoi dati veri,
perché non si potrà aggiornare senza disinstallarlo.

Per aggiornare, scarica il nuovo `rotta.apk` e installalo sopra: i dati restano.

## 5. In alternativa: installarla da Chrome (PWA)

1. Apri `https://TUO-UTENTE.github.io/rotta/` in **Chrome** sul telefono.
2. Menu **⋮ → Aggiungi a schermata Home → Installa**.
3. Dopo la prima apertura funziona anche senza rete.

**Scegli APK oppure PWA**: sono due app distinte, con dati separati. Per passare dall'una all'altra usa
**Opzioni → Esporta backup** e poi **Importa backup**.

## Backup

I dati non vengono copiati da nessuna parte (anche il backup automatico di Android è disattivato).
Ogni tanto vai in **Opzioni → Esporta backup**: nell'APK si apre il menu *Condividi*
(salva su Drive, invia a te stesso…), nella PWA il file finisce nei Download.

## Come funzionano i calcoli

- Il check-in di un giorno registra la notte appena passata. Prima delle 4 del mattino vale ancora il giorno prima.
- Il limite per andare a letto è 00:30 se il giorno prima hai giocato a calcio.
- Il primo pasto libero della settimana (lun-dom) vale 100, i successivi 50.
- Streak: 1 jolly a settimana per ogni obiettivo. Per il sonno conta solo l'orario.
- Un'area senza risposta non entra nel punteggio, ma per la streak è un giorno mancato.
- Le aree in vacanza non contano per punteggio, streak e medie.
- Se cambi un obiettivo o un peso, vale da quel giorno in poi.

## Struttura del codice

| Cartella | Contenuto |
|---|---|
| `src/dominio` | calcoli puri (punteggi, streak, pasto libero, vacanze) e test |
| `src/db` | database Dexie ed esportazione |
| `src/schermate`, `src/componenti` | interfaccia |
| `android` | progetto Android (Capacitor) per l'APK |

Il nome sotto l'icona si cambia in `src/app.config.ts` (per l'APK anche in
`android/app/src/main/res/values/strings.xml`).

Il database è alla versione 3 (tabelle `revisioni`, `xp`, `badge`, `sfide`, `focus`). Per estenderlo aggiungi
`db.version(4)` in `src/db/db.ts` senza modificare le precedenti. I backup delle versioni 1 e 2 si importano ancora.
