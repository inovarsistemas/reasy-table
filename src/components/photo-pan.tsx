import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

const HOLD_MS = 1500;
const MOVE_MS = 6000;

// 0 = começo da foto (base ou esquerda), 1 = o outro lado. Um valor só, na thread nativa, move todas as fotos juntas:
// a lista não ganha uma animação por card, e o card reciclado não recomeça a dele.
const progress = new Animated.Value(0);
let users = 0;
let target = 1;
/** O movimento da vez. Só ele continua: um que foi trocado ou parado termina sem chamar o próximo. */
let running: Animated.CompositeAnimation | null = null;

function move() {
  const run = Animated.sequence([
    Animated.delay(HOLD_MS),
    Animated.timing(progress, { toValue: target, duration: MOVE_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
  ]);
  running = run;
  run.start(({ finished }) => {
    if (running !== run) return;
    // O Animated para o valor quando a última foto sai da tela (numa busca, ao trocar de grupo). Ele
    // segue para as próximas fotos.
    if (finished) target = 1 - target;
    move();
  });
}

function stop() {
  const run = running;
  running = null;
  run?.stop();
}

/** Mantém as fotos em movimento enquanto `active`. Parada, a foto fica onde estava e continua dali. */
export function usePhotoPan(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let on = false;
    let gone = false;
    // Quem desliga as animações no Android vê a foto parada.
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || gone) return;
      on = true;
      if (++users === 1) move();
    });
    return () => {
      gone = true;
      if (on && --users === 0) stop();
    };
  }, [active]);
}

type Size = { width: number; height: number };

/** Tamanho da foto que cobre o quadro sem distorcer, e quanto sobra para fora dele em cada direção. */
export function panLayout(frame: Size, ratio: number) {
  const width = Math.max(frame.width, Math.round(frame.height * ratio));
  const height = Math.max(frame.height, Math.round(frame.width / ratio));
  return { width, height, x: width - frame.width, y: height - frame.height };
}

/** Proporção das fotos já abertas: ao voltar para a lista, a foto entra direto no tamanho certo. */
const ratios = new Map<string, number>();

/**
 * Foto que cobre o quadro e passeia pela parte que ficaria cortada, para aparecer inteira: a mais alta que o quadro, de
 * baixo para cima e de volta; a mais larga, de um lado ao outro.
 */
export function PanPhoto({ uri, photoKey }: { uri: string; photoKey: string }) {
  const [frame, setFrame] = useState<Size | null>(null);
  // Em estado, com a foto a que pertence: lido só do mapa, o React Compiler guardaria o valor de antes de a foto abrir.
  const [loaded, setLoaded] = useState<{ uri: string; ratio: number } | null>(null);
  const ratio = loaded?.uri === uri ? loaded.ratio : ratios.get(uri);
  const pan = frame && ratio ? panLayout(frame, ratio) : null;
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent: { layout } }) => setFrame({ width: layout.width, height: layout.height })}
    >
      <Animated.View
        testID="foto-em-movimento"
        style={
          pan
            ? {
                width: pan.width,
                height: pan.height,
                transform: [
                  { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -pan.x] }) },
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-pan.y, 0] }) },
                ],
              }
            : StyleSheet.absoluteFill
        }
      >
        <Image
          source={{ uri }}
          recyclingKey={photoKey}
          autoplay={false}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          onLoad={({ source }) => {
            if (ratio || !source.width || !source.height) return;
            const opened = source.width / source.height;
            ratios.set(uri, opened);
            setLoaded({ uri, ratio: opened });
          }}
        />
      </Animated.View>
    </View>
  );
}
