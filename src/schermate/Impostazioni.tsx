import { useState, type ReactNode } from 'react';
import { EditorRoutine } from '../componenti/EditorRoutine';
import { Carta, Pulsante, Titolo, numero } from '../componenti/ui';
import { db, ripristina, salvaRegole } from '../db/db';
import { esportaBackup } from '../db/esporta';
import { leggiBackup } from '../dominio/backup';
import { formatta, oggiLogico } from '../dominio/date';
import { regoleAl } from '../dominio/regole';
import { AREE_PUNTEGGIO, TUTTE_LE_AREE, type AreaId, type Dati, type Impostazioni as Imp, type Regole } from '../dominio/tipi';

type CampoNumero = 'oreSonno' | 'maxSchermo' | 'zeroSchermo' | 'corpoSettimana' | 'calcioMin' | 'calcioMax' | 'cervicaleGiorni';

const OBIETTIVI: [CampoNumero, string][] = [
  ['oreSonno', 'Ore di sonno'],
  ['maxSchermo', 'Schermo massimo (min)'],
  ['zeroSchermo', 'Schermo: 0 punti a (min)'],
  ['corpoSettimana', 'Corpo libero a settimana'],
  ['calcioMin', 'Calcio: minimo a settimana'],
  ['calcioMax', 'Calcio: massimo a settimana'],
  ['cervicaleGiorni', 'Cervicale: giorni a settimana'],
];

function Riga({ etichetta, children }: { etichetta: string; children: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{etichetta}</span>
      {children}
    </label>
  );
}

export function Impostazioni({ dati }: { dati: Dati }) {
  const oggi = oggiLogico();
  const r = regoleAl(oggi, dati.regole);
  const imp = dati.impostazioni;

  // Le nuove regole valgono da oggi: il passato resta com'era.
  const regole = (m: Partial<Regole>) => salvaRegole(m, oggi);
  const programmata = dati.regole.map((x) => x.validoDal).filter((d) => d > oggi).sort()[0];
  const salvaImp = (m: Partial<Imp>) => db.impostazioni.put({ ...imp, ...m });

  return (
    <>
      <Titolo>Impostazioni</Titolo>
      <p className="rounded-3xl bg-attenzione/15 p-4 text-sm text-attenzione">
        I dati stanno <b>solo su questo telefono</b>. Se disinstalli l'app, cancelli i dati o perdi il telefono, li
        perdi. Esporta un backup ogni tanto e conservalo altrove.
      </p>

      <Carta titolo="Backup">
        <Backup />
      </Carta>

      <Carta titolo="Obiettivi" destra="le modifiche valgono da oggi">
        <div className="flex flex-col gap-2">
          {programmata && (
            <p className="text-xs text-tenue">Dal {formatta(programmata, { day: 'numeric', month: 'long' })} entrano in vigore gli obiettivi accettati nella revisione.</p>
          )}
          <Riga etichetta="A letto entro le">
            <input type="time" className="w-32" value={r.oraLetto} onChange={(e) => e.target.value && regole({ oraLetto: e.target.value })} />
          </Riga>
          <Riga etichetta="Eccezione calcio il giorno prima">
            <input type="checkbox" checked={r.eccezioneCalcio} onChange={(e) => regole({ eccezioneCalcio: e.target.checked })} />
          </Riga>
          {r.eccezioneCalcio && (
            <Riga etichetta="Dopo il calcio entro le">
              <input type="time" className="w-32" value={r.oraLettoDopoCalcio} onChange={(e) => e.target.value && regole({ oraLettoDopoCalcio: e.target.value })} />
            </Riga>
          )}
          {OBIETTIVI.map(([campo, etichetta]) => (
            <Riga key={campo} etichetta={etichetta}>
              <CampoNum key={r[campo]} valore={r[campo]} minimo={1} onSalva={(v) => regole({ [campo]: v })} />
            </Riga>
          ))}
        </div>
      </Carta>

      <Carta titolo="Pesi del punteggio" destra="0 = non conta">
        <div className="flex flex-col gap-2">
          {AREE_PUNTEGGIO.map((a) => (
            <Riga key={a} etichetta={imp.nomi[a]}>
              <CampoNum key={r.pesi[a]} valore={r.pesi[a]} minimo={0} onSalva={(v) => regole({ pesi: { ...r.pesi, [a]: v } })} />
            </Riga>
          ))}
        </div>
      </Carta>

      <Carta titolo="Aree" destra="attiva e rinomina">
        <div className="flex flex-col gap-2">
          {TUTTE_LE_AREE.map((a) => (
            <div key={a} className="flex items-center gap-3">
              <input type="checkbox" aria-label={`Attiva ${imp.nomi[a]}`} checked={r.attive[a]}
                onChange={(e) => regole({ attive: { ...r.attive, [a]: e.target.checked } })} />
              <input key={imp.nomi[a]} className="flex-1 text-sm" maxLength={30} defaultValue={imp.nomi[a]} aria-label="Nome area"
                onBlur={(e) => e.target.value.trim() && salvaImp({ nomi: { ...imp.nomi, [a]: e.target.value.trim() } })} />
            </div>
          ))}
        </div>
      </Carta>

      <Carta titolo="Giorni di calcio" icona="calcio" destra="facoltativi">
        <p className="mb-3 text-sm text-tenue">Il coach non propone corpo libero in questi giorni e in quelli dopo, se ci sono alternative.</p>
        <div className="grid grid-cols-7 gap-1">
          {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((lettera, n) => (
            <Pulsante key={n} className="px-0" aria-label={['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'][n]}
              attivo={imp.giorniCalcio.includes(n)}
              onClick={() => salvaImp({ giorniCalcio: imp.giorniCalcio.includes(n) ? imp.giorniCalcio.filter((x) => x !== n) : [...imp.giorniCalcio, n] })}>
              {lettera}
            </Pulsante>
          ))}
        </div>
      </Carta>

      <EditorRoutine dati={dati} tipo="cervicale" />
      <EditorRoutine dati={dati} tipo="corpo" />

      <Carta titolo="Record da tracciare" icona="corpo" destra="nelle misure settimanali">
        <div className="flex flex-col gap-2">
          {imp.eserciziRecord.map((e) => (
            <div key={e} className="flex items-center justify-between gap-2 text-sm">
              <span>{e}</span>
              <Pulsante aria-label={`Togli ${e}`} onClick={() => salvaImp({ eserciziRecord: imp.eserciziRecord.filter((x) => x !== e) })}>✕</Pulsante>
            </div>
          ))}
          <form className="flex gap-2" onSubmit={(ev) => {
            ev.preventDefault();
            const campo = ev.currentTarget.elements.namedItem('esercizio') as HTMLInputElement;
            const nome = campo.value.trim();
            if (nome && !imp.eserciziRecord.includes(nome)) salvaImp({ eserciziRecord: [...imp.eserciziRecord, nome] });
            campo.value = '';
          }}>
            <input name="esercizio" className="flex-1 text-sm" placeholder="es. Piegamenti alle parallele" maxLength={30} />
            <Pulsante type="submit">Aggiungi</Pulsante>
          </form>
        </div>
      </Carta>

      <Vacanze dati={dati} />

      <Carta titolo="Aspetto">
        <div className="flex flex-col gap-2">
          <Riga etichetta="Nome nell'app">
            <input key={imp.nomeApp} className="w-40" maxLength={20} defaultValue={imp.nomeApp}
              onBlur={(e) => e.target.value.trim() && salvaImp({ nomeApp: e.target.value.trim() })} />
          </Riga>
          <Riga etichetta="Tema scuro">
            <input type="checkbox" checked={imp.tema === 'scuro'} onChange={(e) => salvaImp({ tema: e.target.checked ? 'scuro' : 'chiaro' })} />
          </Riga>
        </div>
      </Carta>
    </>
  );
}

function CampoNum({ valore, minimo, onSalva }: { valore: number; minimo: number; onSalva: (v: number) => void }) {
  const [testo, setTesto] = useState(String(valore));
  return (
    <input inputMode="decimal" className="w-24 text-right" value={testo} onChange={(e) => setTesto(e.target.value)}
      onBlur={() => {
        const v = numero(testo);
        if (v === undefined || v < minimo) setTesto(String(valore));
        else if (v !== valore) onSalva(v);
      }} />
  );
}

function Backup() {
  const [messaggio, setMessaggio] = useState('');

  const importa = async (file: File) => {
    try {
      const dati = leggiBackup(await file.text());
      if (!confirm(`Importare un backup con ${dati.giorni.length} giorni? Tutti i dati attuali verranno sostituiti.`)) return;
      await ripristina(dati);
      setMessaggio('Backup importato.');
    } catch (e) {
      setMessaggio((e as Error).message);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Pulsante onClick={() => esportaBackup().catch(() => setMessaggio('Esportazione annullata o non riuscita.'))}>
        Esporta backup
      </Pulsante>
      <label className="flex min-h-11 items-center justify-center rounded-xl bg-rilievo text-sm font-medium">
        Importa backup
        <input type="file" accept=".json,application/json" className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) importa(file);
          }} />
      </label>
      {messaggio && <p className="text-sm text-tenue" role="status">{messaggio}</p>}
    </div>
  );
}

function Vacanze({ dati }: { dati: Dati }) {
  const [dal, setDal] = useState(oggiLogico());
  const [al, setAl] = useState(oggiLogico());
  const [aree, setAree] = useState<AreaId[]>(['dieta']);
  const { nomi } = dati.impostazioni;
  const breve = (d: string) => formatta(d, { day: 'numeric', month: 'short', year: '2-digit' });

  return (
    <Carta titolo="Modalità vacanza">
      <div className="flex gap-2">
        <label className="flex min-w-0 flex-1 flex-col text-sm text-tenue">
          Dal<input type="date" value={dal} onChange={(e) => setDal(e.target.value)} />
        </label>
        <label className="flex min-w-0 flex-1 flex-col text-sm text-tenue">
          Al<input type="date" value={al} onChange={(e) => setAl(e.target.value)} />
        </label>
      </div>
      <p className="mt-3 mb-1 text-sm text-tenue">Aree in pausa</p>
      <div className="grid grid-cols-2 gap-2">
        {TUTTE_LE_AREE.map((a) => (
          <Pulsante key={a} attivo={aree.includes(a)} onClick={() => setAree(aree.includes(a) ? aree.filter((x) => x !== a) : [...aree, a])}>
            {nomi[a]}
          </Pulsante>
        ))}
      </div>
      <Pulsante className="mt-3 w-full" disabled={!dal || !al || al < dal || aree.length === 0}
        onClick={() => db.vacanze.add({ dal, al, aree })}>
        Aggiungi vacanza
      </Pulsante>
      <ul className="mt-3 flex flex-col gap-2">
        {dati.vacanze.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 text-sm">
            <span>
              {breve(v.dal)} – {breve(v.al)}<br />
              <span className="text-tenue">{v.aree.map((a) => nomi[a]).join(', ')}</span>
            </span>
            <Pulsante aria-label="Elimina vacanza" onClick={() => confirm('Eliminare questa vacanza?') && db.vacanze.delete(v.id!)}>✕</Pulsante>
          </li>
        ))}
      </ul>
    </Carta>
  );
}
