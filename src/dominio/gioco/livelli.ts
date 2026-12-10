import { LIVELLI } from './config';

export interface Livello {
  livello: number;
  nome: string;
  nelLivello: number; // XP già raccolti in questo livello
  perSalire: number;
}

export const xpPerSalire = (livello: number) => Math.round(LIVELLI.primo * LIVELLI.crescita ** (livello - 1));

export function livelloDa(xp: number): Livello {
  let livello = 1;
  let resto = xp;
  while (resto >= xpPerSalire(livello)) resto -= xpPerSalire(livello++);
  const nome = [...LIVELLI.nomi].reverse().find(([da]) => livello >= da)![1];
  return { livello, nome, nelLivello: resto, perSalire: xpPerSalire(livello) };
}
