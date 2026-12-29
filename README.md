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
de PDV), segure o número da mesa por 2 segundos e escolha seu nome e digite a sua senha de colaborador.
Se o Reasy não puder conferir, a tela oferece a senha da Inovar.

### Travar o tablet no app

Travado, o cliente não sai do app: sem início, recentes, notificações nem menu de desligar, e o app abre sozinho ao
reiniciar. Para isso o app precisa ser o **dono do dispositivo**, o que se faz uma vez por tablet, com ele num
computador:

1. Tire **todas** as contas do tablet (Google, Samsung) e o PIN da tela. O Android recusa se sobrar conta. Num tablet
   novo ou restaurado, basta pular o login.
2. Instale o app e rode:

   ```bash
   adb shell dpm set-device-owner br.com.inovarsistemas.reasytable/br.com.inovarsistemas.kiosk.KioskAdminReceiver
   ```

3. Desligue a depuração USB, para ninguém mexer no tablet por um cabo.
4. Abra o app e pareie. A trava entra depois do primeiro pareamento.

Para sair: ajustes, senha de colaborador, **Sair do app**. Trava de novo ao voltar para o app. **Remover**, em "Bloqueio do
tablet", desfaz o passo 2, e é necessário antes de desinstalar.

## Estrutura

```
src/
  app/          rotas (Expo Router); _layout.tsx decide a tela inicial de cada estado
  screens/      corpo das telas
  components/   componentes do design system Reasy
  theme/        tokens: cores, espaço, tipografia, raio, sombra
  api/          cliente HTTP, rotas do PDV, tipos do contrato
  connection/   pareamento, conferência assinada (Ed25519) e estado da conexão com o PDV
  kiosk/        trava do tablet no app
  comanda/      leitura do QR da comanda
  support/      senhas dos ajustes e o limite de tentativas
  cart/         o pedido em montagem, salvo no aparelho, e o envio para a cozinha
  data/         consultas ao PDV com React Query
```

Módulos nativos: `modules/argon2` confere a senha da Inovar; `modules/kiosk` trava o tablet (lock task do Android).

`api/` e `connection/` vieram do app do garçom (Reasy Pedidos). Correção num deles costuma valer no outro.
