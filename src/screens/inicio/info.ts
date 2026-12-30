import type { DeviceSettings, OpeningHour } from '@/api/types';

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** Uma linha por dia cadastrado, de segunda a domingo. Só informa: o tablet funciona fora do horário. */
export function hoursLines(hours: OpeningHour[]) {
  return [1, 2, 3, 4, 5, 6, 0].flatMap((day) => {
    const times = hours
      .filter((h) => h.weekday === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((h) => `${h.startTime.slice(0, 5)} às ${h.endTime.slice(0, 5)}`);
    return times.length ? [`${DAYS[day]}: ${times.join(' e ')}`] : [];
  });
}

/** O botão do cabeçalho e o que ele abre. null: nada cadastrado. */
export function restaurantInfo({ wifi, openingHours }: DeviceSettings) {
  const hours = hoursLines(openingHours);
  if (!wifi && !hours.length) return null;
  return {
    title: wifi ? (hours.length ? 'Wi-Fi e horário' : 'Wi-Fi') : 'Horário',
    icon: wifi ? ('wifi' as const) : ('relogio' as const),
    message: [
      ...(wifi ? [`Rede: ${wifi.name}\n${wifi.password ? `Senha: ${wifi.password}` : 'Rede sem senha'}`] : []),
      ...(hours.length ? [`Horário de atendimento\n${hours.join('\n')}`] : []),
    ].join('\n\n'),
  };
}
