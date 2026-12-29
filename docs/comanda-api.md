# Comanda no tablet: o que a API precisa ter

Proposta do app para o time do PDV. O app já está pronto para isto; enquanto a rota do item 1 não existir (404), ele
trabalha só com a mesa, como hoje. Tudo com `Authorization: Bearer <deviceToken>`.

## 1. Saber a forma de trabalho: `GET /v1/device/settings` (nova)

```json
{ "usesTables": false, "usesComandas": true, "comandaTableEnabled": true }
```

Os mesmos valores que `GET /v1/tables` já manda ao app do garçom. São três formas:

| Forma | `usesTables` | `usesComandas` | `comandaTableEnabled` | Para onde vai o pedido do tablet |
|---|---|---|---|---|
| Só mesas | `true` | `false` | tanto faz | Mesa do aparelho |
| Só comandas | tanto faz | `true` | `false` | Comanda lida, **sem** mesa |
| Comandas com mesa atribuída | tanto faz | `true` | `true` | Comanda lida, **com** a mesa do aparelho |

- Mesas e comandas ligadas juntas: valem as comandas, como no app do garçom.
- Nas duas formas com comanda, o cliente lê o QR dela ao pedir e ao abrir a conta.
- Os três campos vêm sempre. O app consulta ao abrir o carrinho, a conta e os ajustes, e de novo ao tocar em Enviar pedido: a
  mudança no Reasy vale sem reiniciar o tablet.

## 2. Lançar na comanda: `POST /v1/device/order/launch`

Campo novo e opcional, `comandaNumber`:

```json
{ "comandaNumber": 12, "items": [ { "productId": 877, "quantity": 2 } ] }
```

- O pedido vai para a comanda 12, que é aberta se estiver livre.
- Com `comandaTableEnabled` ligado, o PDV anota nela a mesa cadastrada no aparelho; desligado, não anota. O app não manda a
  mesa: vale a do cadastro.
- `Idempotency-Key`, `notLaunched` e os outros erros continuam iguais.
- Comanda que não existe ou não pode receber itens: `422` com `error: "comanda_invalid"`. O código separado deixa o app
  pedir outra comanda em vez de mandar chamar o garçom por causa da impressora.
- Com comandas ligadas e sem `comandaNumber`: recusar com `422 business`, para nada cair na mesa por engano.

## 3. Consumo da comanda: `GET /v1/device/order?comanda=12`

```json
{ "tableNumber": 5, "comandaNumber": 12, "order": { "…": "igual ao de hoje, só com os itens da comanda" } }
```

- `order: null` se a comanda não tiver pedido em andamento.
- `comandaNumber` de volta é obrigatório: sem ele o app não mostra nada, para nunca exibir a mesa inteira no lugar da
  comanda.

## 4. Parear e trocar de mesa com as mesas desligadas

Hoje `POST /v1/pairing` e `PUT /v1/device/table` recusam (`422`) quando as mesas estão desligadas. Nas formas com comanda
eles precisam aceitar o número da mesa, senão o tablet não pareia.

## A confirmar

- O QR da comanda traz só o número dela, como no app do garçom?
- Comanda já aberta em outra mesa: ao receber um pedido deste tablet, a mesa dela muda para a do tablet ou continua a primeira?
