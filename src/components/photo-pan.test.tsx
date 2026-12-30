import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { PanPhoto, panLayout } from './photo-pan';

const mockImage = jest.fn();
jest.mock('expo-image', () => ({
  Image: (props: object) => {
    mockImage(props);
    return null;
  },
}));

it('cobre o quadro sem distorcer e sobra só na direção que seria cortada', () => {
  const frame = { width: 160, height: 132 };
  expect(panLayout(frame, 0.5)).toEqual({ width: 160, height: 320, x: 0, y: 188 });
  expect(panLayout(frame, 2)).toEqual({ width: 264, height: 132, x: 104, y: 0 });
  expect(panLayout(frame, 160 / 132)).toEqual({ width: 160, height: 132, x: 0, y: 0 });
});

it('começa pela base da foto quando ela é mais alta que o quadro', async () => {
  await render(<PanPhoto uri="file:///alta.jpg" photoKey="1" />);
  const photo = () => screen.getByTestId('foto-em-movimento');
  await fireEvent(photo().parent!, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 160, height: 132 } } });
  const { onLoad } = mockImage.mock.lastCall[0];
  await act(async () => onLoad({ source: { width: 500, height: 1000 } }));
  expect(StyleSheet.flatten(photo().props.style)).toMatchObject({
    width: 160,
    height: 320,
    transform: [{ translateX: 0 }, { translateY: -188 }],
  });
});
