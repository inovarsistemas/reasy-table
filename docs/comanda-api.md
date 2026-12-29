# Comanda no tablet: contrato com o Reasy

Aviso do time do PDV de 2026-12-29. Vale a partir da versão do Reasy com esta alteração, ainda não publicada nem validada
com o app real. Tudo com `Authorization: Bearer <deviceToken>`.

## Modo da loja: `GET /v1/device`

```json
{ "tableNumber": 5, "orderMode": "comanda", "foodEnabled": true }
```

| `orderMode` | Quando | O que o app faz |
|---|---|---|
| `"mesa"` | Mesas ligadas, mesmo com comandas ligadas também | Pedido e conta da mesa, sem pedir comanda |
| `"comanda"` | Mesas desligadas, Comandas e "Mesa na comanda" ligadas | Lê a comanda para pedir e para ver a conta |
| `null` | A loja não aceita pedido pelo tablet | Só o cardápio: sem adicionar, carrinho, conta nem garçom |

- `404`: Reasy ainda sem a rota. O app trabalha só com a mesa.
- O app consulta ao abrir, ao tocar para começar, ao abrir as telas que dependem do modo, antes de enviar e depois de um `422`.

## Lançar: `POST /v1/device/order/launch`

`{ "comandaNumber": 12, "items": [ … ] }`. A comanda sem pedido em andamento é aberta, e o Reasy grava nela a mesa do
tablet. Número novo, `Idempotency-Key` nova.

## Consultar: `GET /v1/device/order?comandaNumber=12`

`order: null` é comanda sem pedido em andamento. O app confere `order.type` e `order.number` antes de mostrar, para nunca
exibir o consumo de outro no lugar.

## Erros

- `400 validation`: `comandaNumber` menor que 1 ou não numérico.
- `422 business`: comanda em outra mesa, `comandaNumber` fora do modo comanda ou lançamento sem ele no modo comanda.
- O código é o mesmo para tudo: o app reconhece "outra mesa" pelo texto "Esta comanda está em outra mesa. Chame o garçom.".
  Se o texto mudar no Reasy, o cliente vê o aviso genérico.

## Cuidados

- O app mostra o número lido e pede confirmação antes de enviar: o Reasy não sabe quais comandas existem, e um número errado
  abre outra.
- O número não fica guardado entre pedidos: cada envio e cada abertura da conta leem de novo. As exceções são o envio sem
  resposta, que repete a mesma comanda, e "Ver conta" logo depois de pedir.
