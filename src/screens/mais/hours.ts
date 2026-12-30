import type { DeviceSettings, OpeningHour } from '@/api/types';

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
/** A semana na tela vai de segunda a domingo. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** "18:00" vira "18h"; "18:30", "18h30". */
const short = (time: string) => `${Number(time.slice(0, 2))}h${time.slice(3, 5) === '00' ? '' : time.slice(3, 5)}`;

/** Os horários, com os dias seguidos de mesmo horário numa linha só ("Terça a domingo"). Só informa: o tablet funciona fora deles. */
export function hoursLines(hours: OpeningHour[]) {
  const groups: { days: number[]; times: string }[] = [];
  let previous = '';
  for (const day of WEEK) {
    const times = hours
      .filter((h) => h.weekday === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((h) => `das ${short(h.startTime)} às ${short(h.endTime)}`)
      .join(' e ');
    if (times && times === previous) groups[groups.length - 1].days.push(day);
    else if (times) groups.push({ days: [day], times });
    previous = times;
  }
  return groups.map(({ days, times }) => {
    const first = DAYS[days[0]];
    const last = DAYS[days[days.length - 1]].toLowerCase();
    if (days.length === 7) return { days: 'Todos os dias', times };
    if (days.length === 1) return { days: first, times };
    return { days: `${first} ${days.length === 2 ? 'e' : 'a'} ${last}`, times };
  });
}

/** Até que horas está aberto agora. null: fora do horário cadastrado. */
export function openUntil(hours: OpeningHour[], now: Date) {
  const today = now.getDay();
  const at = now.getHours() * 60 + now.getMinutes();
  const open = hours.find((h) => {
    const start = minutes(h.startTime);
    const end = minutes(h.endTime);
    // Fim menor que o começo: termina no dia seguinte.
    const overnight = end < start;
    if (h.weekday === today && at >= start && (overnight || at < end)) return true;
    return overnight && h.weekday === (today + 6) % 7 && at < end;
  });
  return open ? short(open.endTime) : null;
}

/** Se há o que mostrar em "Sobre"; sem nada cadastrado, a opção não aparece no menu. */
export const hasInfo = (s: DeviceSettings | null | undefined) => !!s && (!!s.wifi || s.openingHours.length > 0);
