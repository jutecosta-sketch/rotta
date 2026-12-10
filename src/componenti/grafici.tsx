import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatta } from '../dominio/date';
import { Carta } from './ui';

interface Props {
  titolo: string;
  dati: { data: string; valore: number | null }[];
  tipo?: 'linea' | 'barre';
  riferimento?: number;
  dominio?: [number | 'auto', number | 'auto'];
  unita?: string;
  nota?: string;
  colore?: string;
}

/** Una serie per grafico: il titolo dice cosa mostra, il tocco mostra il valore. */
export function Grafico({ titolo, dati, tipo = 'linea', riferimento, dominio = [0, 'auto'], unita = '', nota, colore = 'var(--color-accento)' }: Props) {
  const corto = (d: string) => formatta(d, { day: 'numeric', month: 'numeric' });
  const comuni = (
    <>
      <CartesianGrid vertical={false} stroke="var(--color-rilievo)" />
      <XAxis dataKey="data" tickFormatter={corto} minTickGap={24} tickLine={false} axisLine={false}
        tick={{ fill: 'var(--color-tenue)', fontSize: 11 }} />
      <YAxis width={36} domain={dominio} tickLine={false} axisLine={false} allowDecimals={false}
        tick={{ fill: 'var(--color-tenue)', fontSize: 11 }} />
      <Tooltip
        cursor={{ stroke: 'var(--color-tenue)', fill: 'var(--color-rilievo)' }}
        contentStyle={{ background: 'var(--color-rilievo)', border: 0, borderRadius: 8, color: 'var(--color-testo)' }}
        itemStyle={{ color: 'var(--color-testo)' }}
        labelFormatter={(d) => formatta(String(d), { weekday: 'short', day: 'numeric', month: 'short' })}
        formatter={(v) => [`${Math.round(Number(v) * 10) / 10}${unita}`, titolo]}
      />
      {riferimento !== undefined && <ReferenceLine y={riferimento} stroke="var(--color-tenue)" strokeDasharray="4 4" />}
    </>
  );

  return (
    <Carta titolo={titolo} destra={nota}>
      {dati.every((d) => d.valore === null) ? (
        <p className="py-6 text-center text-sm text-tenue">Ancora nessun dato in questo periodo.</p>
      ) : (
        <ResponsiveContainer width="100%" height={160}>
          {tipo === 'linea' ? (
            <LineChart data={dati} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              {comuni}
              <Line dataKey="valore" stroke={colore} strokeWidth={2} connectNulls
                dot={dati.length <= 14 ? { r: 4, fill: colore } : false} isAnimationActive={false} />
            </LineChart>
          ) : (
            <BarChart data={dati} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              {comuni}
              <Bar dataKey="valore" fill={colore} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
          )}
        </ResponsiveContainer>
      )}
    </Carta>
  );
}
