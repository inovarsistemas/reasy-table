import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { dialog, DialogHost } from '.';

it('escolhe de 1 até o máximo e começa do 1 na vez seguinte', async () => {
  await render(<DialogHost />);
  for (const taps of [2, 0]) {
    let answer: number | null = null;
    await act(async () => void dialog.quantity({ title: 'Guardanapo', max: 3, confirmLabel: 'Pedir' }).then((n) => (answer = n)));
    expect(screen.getByRole('button', { name: 'Diminuir quantidade' })).toBeDisabled();
    for (let i = 0; i < taps; i++) await fireEvent.press(screen.getByRole('button', { name: 'Aumentar quantidade' }));
    if (taps) expect(screen.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Pedir' }));
    expect(answer).toBe(taps + 1);
  }
});
