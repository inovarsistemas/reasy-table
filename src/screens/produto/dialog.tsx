import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { Button } from '@/components/button';
import { ProductPhoto } from '@/components/catalog-photo';
import { Price, ProductBadges } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { useMenuOnly, useProductQuery, useSuggestedProduct } from '@/data/queries';
import { radius, spacing, useTheme } from '@/theme';

import { closeProduct, openProduct, type OpenProduct } from './open';
import { AddBar, addToOrder, NoteField } from './parts';
import { offerSuggestion } from './suggestion';

/** Igual para todo produto, com ou sem foto. Só encolhe se não couber (teclado aberto); o texto rola. */
const HEIGHT = 460;

/**
 * Produto sem perguntas, numa janela por cima do cardápio. É uma View, e não um Modal, para o teclado
 * empurrar a janela como nas outras telas.
 */
export function ProductDialog({ product, line }: OpenProduct) {
  const { colors, shadows } = useTheme();
  const [qty, setQty] = useState(line?.qty ?? 1);
  const [note, setNote] = useState(line?.note ?? '');
  const menuOnly = useMenuOnly();
  const { data: fresh } = useProductQuery(product);
  const { price, originalPrice, groupName } = fresh ?? product;
  const suggested = useSuggestedProduct(line ? null : (fresh ?? product).suggestedProductId);
  const observation = fresh?.observation?.trim();

  // O produto ganhou perguntas no PDV depois que o cardápio carregou: segue na tela que sabe perguntar.
  useEffect(() => {
    if (fresh?.questions?.length) openProduct(fresh, line);
  }, [fresh, line]);

  const add = () => {
    const ok = addToOrder({
      id: line?.id,
      productId: product.id,
      name: product.name,
      groupName,
      price,
      qty,
      note: note.trim(),
      answers: [],
      asks: false,
    });
    if (!ok) return;
    closeProduct();
    if (!line) void offerSuggestion(suggested);
  };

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
            maxWidth: 880,
            height: HEIGHT,
            flexShrink: 1,
            flexDirection: 'row',
            overflow: 'hidden',
            backgroundColor: colors.bgSurface,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            boxShadow: shadows.raised,
          }}
        >
          <View style={{ width: '40%' }}>
            <ProductPhoto productId={product.id} iconSize={64} style={{ flex: 1, borderRadius: 0, borderWidth: 0 }} />
            <ProductBadges product={fresh ?? product} />
          </View>
          <View style={{ flex: 1 }}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: spacing.x5, gap: spacing.x3 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl }}>
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <ThemedText variant="bodySecondary">{groupName}</ThemedText>
                  <ThemedText variant="dialogTitle" accessibilityRole="header">
                    {product.name}
                  </ThemedText>
                </View>
                <Button variant="ghost" icon="fechar" accessibilityLabel="Fechar" onPress={closeProduct} />
              </View>
              <Price variant="productPrice" oldVariant="body" value={price} old={originalPrice} />
              {observation ? <ThemedText variant="bodySecondary">{observation}</ThemedText> : null}
              {menuOnly ? null : <NoteField value={note} onChange={setNote} />}
            </ScrollView>
            {/* Fora da rolagem: uma observação longa não esconde o botão. */}
            <View style={{ paddingHorizontal: spacing.x5, paddingTop: spacing.xl, paddingBottom: spacing.x5 }}>
              <AddBar qty={qty} onChange={setQty} unit={price} title={line ? 'Salvar' : 'Adicionar'} onAdd={add} />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
