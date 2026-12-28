import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import type { CatalogProduct } from '@/api/types';
import { Button } from '@/components/button';
import { ProductPhoto } from '@/components/catalog-photo';
import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme';
import { brl } from '@/utils/format';

import { closeProduct } from './open';
import { NoteField, QuantityTotal } from './parts';

/**
 * Produto sem perguntas, numa janela por cima do cardápio. É uma View, e não um Modal, para o teclado
 * empurrar a janela como nas outras telas.
 */
export function ProductDialog({ product }: { product: CatalogProduct }) {
  const { colors, shadows } = useTheme();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      closeProduct();
      return true;
    });
    return () => {
      back.remove();
      // Saiu do cardápio com a janela aberta (a sessão caiu, a mesa mudou): não reabre na volta.
      closeProduct();
    };
  }, []);

  return (
    <View accessibilityViewIsModal style={StyleSheet.absoluteFill}>
      <Pressable
        accessible={false}
        onPress={closeProduct}
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
      />
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.x3 }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 760,
            minHeight: 380,
            flexShrink: 1,
            flexDirection: 'row',
            overflow: 'hidden',
            backgroundColor: colors.bgSurface,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            boxShadow: shadows.raised,
          }}
        >
          <ProductPhoto productId={product.id} iconSize={64} style={{ width: '44%', borderRadius: 0, borderWidth: 0 }} />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, padding: spacing.x5, gap: spacing.x3 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl }}>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <ThemedText variant="bodySecondary">{product.groupName}</ThemedText>
                <ThemedText variant="dialogTitle" accessibilityRole="header">
                  {product.name}
                </ThemedText>
              </View>
              <Button variant="ghost" icon="fechar" accessibilityLabel="Fechar" onPress={closeProduct} />
            </View>
            <ThemedText variant="productPrice">{brl(product.price)}</ThemedText>
            <NoteField value={note} onChange={setNote} />
            <View style={{ marginTop: 'auto' }}>
              <QuantityTotal qty={qty} onChange={setQty} unit={product.price} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
