# Reasy Table

Cardápio em tablet que fica na mesa: o cliente vê os produtos e pede direto para a cozinha. Feito com Expo
(SDK 58) e Expo Router, só para Android, em paisagem. Fala com o PDV na rede local pela API Food v1
(`docs/guia-tablet.md`; `docs/openapi.json` é do app do garçom). O plano está em `docs/plano.md` e o que falta na API em `docs/pedidos-api-pdv.md`.

## Rodar

```bash
npm install
npx expo run:android   # build de desenvolvimento (tem módulos nativos; não roda no Expo Go)
```

Antes de dar algo por pronto: `npm run lint`, `npm run typecheck` e `npm test`.

## Instalar numa mesa

1. No Reasy: Configurações, Apps Externos, Parear aparelho, **Autoatendimento**.
2. **Ler o QR** no tablet.
3. **Digitar o número da mesa.**

Depois disso o tablet abre sempre no descanso. Para abrir os ajustes (trocar de mesa ou
de PDV), segure o número da mesa por 2 segundos e digite a senha da Inovar.

## Estrutura

```
src/
  app/          rotas (Expo Router); _layout.tsx decide a tela inicial de cada estado
  screens/      corpo das telas
  components/   componentes do design system Reasy
  theme/        tokens: cores, espaço, tipografia, raio, sombra
  api/          cliente HTTP, rotas do PDV, tipos do contrato
  connection/   pareamento, conferência assinada (Ed25519) e estado da conexão com o PDV
  support/      senha da Inovar e o limite de tentativas
  cart/         o pedido em montagem, salvo no aparelho, e o envio para a cozinha
  data/         consultas ao PDV com React Query
```

`modules/argon2` é o módulo nativo que confere a senha da Inovar.

`api/` e `connection/` vieram do app do garçom (Reasy Pedidos). Correção num deles costuma valer no outro.
