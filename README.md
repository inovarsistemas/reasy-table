# Reasy Table

Cardápio em tablet que fica na mesa: o cliente vê os produtos e pede direto para a cozinha. Feito com Expo
(SDK 58) e Expo Router, só para Android, em paisagem. Fala com o PDV na rede local pela API Food v1
(`docs/openapi.json`). O plano está em `docs/plano.md` e o que falta na API em `docs/pedidos-api-pdv.md`.

## Rodar

```bash
npm install
npx expo run:android   # build de desenvolvimento (tem módulos nativos; não roda no Expo Go)
```

Antes de dar algo por pronto: `npm run lint`, `npm run typecheck` e `npm test`.

## Instalar numa mesa

1. **Parear:** ler o QR de "Parear aparelho" do PDV.
2. **Entrar** com um colaborador. É provisório, até a API ter um acesso próprio da mesa.
3. **Escolher a mesa** e criar o PIN dos ajustes.

Depois disso o tablet abre sempre no descanso. Para abrir os ajustes (trocar de mesa, de PIN, de colaborador ou de
PDV), segure o número da mesa por 2 segundos e digite o PIN. Quem esqueceu o PIN entra com a senha do colaborador.

## Estrutura

```
src/
  app/          rotas (Expo Router); _layout.tsx decide a tela inicial de cada estado
  screens/      corpo das telas
  components/   componentes do design system Reasy
  theme/        tokens: cores, espaço, tipografia, raio, sombra
  api/          cliente HTTP, rotas do PDV, tipos do contrato e parser do tempo real (SSE)
  connection/   pareamento, conferência assinada (Ed25519) e estado da conexão com o PDV
  session/      login provisório, tratamento dos 401 e o stream de tempo real
  table/        a mesa do tablet e o PIN dos ajustes
  cart/         o pedido em montagem, salvo no aparelho, e o envio para a cozinha
  data/         consultas ao PDV com React Query
```

`api/`, `connection/` e `session/` vieram do app do garçom (Reasy Pedidos). Correção num deles costuma valer no outro.
