# Tablet de autoatendimento — Guia de integração com o Reasy (API Food v1)

Versão 1 do contrato · 2026-12-28 · Inovar Sistemas

Vale o guia do app do garçom (`guia-app-garcom.md`, do time do PDV; não está neste repositório) para as regras gerais
(§3), a conferência do Reasy (§5), a busca do endereço (§6), o catálogo (§8), o lançamento (§10) e os erros (§12).
Aqui está só o que muda no tablet.

## 1. O que muda

| | Garçom | Tablet |
|---|---|---|
| `channel` no pareamento | `garcom` | `tablet` |
| Login de colaborador | sim | não |
| Token das rotas | `sessionToken` | `deviceToken` |
| Mesa | escolhida a cada pedido | fixa no aparelho |

**Não disponível no tablet:** mapa de mesas, pedidos de outras mesas, conferência da conta e tempo real (`/v1/events`).

## 2. Pareamento

1. No Reasy: **⋮ → Configurações → Apps Externos → Parear aparelho → Autoatendimento**.
2. O tablet lê o QR (mesmo conteúdo do garçom) e pergunta o número da mesa.
3. O tablet chama:

**`POST /v1/pairing`** (sem auth)
```json
// requisição
{ "code": "483920", "deviceName": "Tablet 05", "channel": "tablet", "tableNumber": 5 }
// 200
{ "deviceToken": "…", "deviceId": "…", "centralId": "b1c5…", "centralPublicKey": "…",
  "tableNumber": 5, "supportPasswordHash": "$argon2id$v=19$m=…,t=…,p=…$<sal>$<hash>" }
```

- `tableNumber` é obrigatório. Ausente ou menor que 1: `400 validation`. Mesa que não existe no salão, ou mesas
  desligadas no Reasy: `422 business`. Nos dois casos o código continua valendo: corrija a mesa e envie de novo.
- O QR gerado para Garçom não pareia tablet, e vice-versa: `422 business`.

## 3. Senha da Inovar

`supportPasswordHash` serve para o tablet conferir a senha da Inovar no próprio aparelho, mesmo sem rede.

- É um hash **Argon2id** no formato PHC. Os parâmetros e o sal vêm no texto: use o `verify` de uma biblioteca Argon2,
  sem montar o hash à mão.
- Guarde no armazenamento seguro, junto do `deviceToken`. Não mostre nem grave em log.
- Só vem no pareamento. Se a senha mudar numa versão nova do Reasy, o tablet precisa parear de novo.

## 4. Trocar a mesa do tablet

**`PUT /v1/device/table`** (auth: `Authorization: Bearer <deviceToken>`)
```json
// requisição
{ "tableNumber": 8 }
// 200
{ "tableNumber": 8 }
```

- Muda só a mesa do aparelho. O pedido aberto na mesa anterior continua nela.
- O Reasy não pede senha nesta rota: o tablet deve pedir a senha da Inovar (§3) antes de chamar.
- Mesa inválida: `400` ou `422`, como no pareamento. Aparelho revogado: `401 device_invalid` (volta ao pareamento).

## 5. Catálogo

As rotas de `/v1/catalog/*` aceitam o `deviceToken` do tablet no `Authorization`. Respostas iguais às do garçom.
Aparelho revogado: `401 device_invalid`.

## 6. Pedido da mesa

**`GET /v1/device/order`** (auth: `deviceToken`)
```json
// 200
{ "tableNumber": 5, "order": { "uuid": "…", "status": "aberta", "total": 54.0, "items": [ … ] } }
```

- `order` tem o formato de `GET /v1/orders/{uuid}` do guia do garçom. `null` = mesa sem pedido em andamento.
- Traz tudo o que está na mesa, inclusive o que o garçom ou o caixa lançou.
- Sem tempo real: consulte ao abrir a tela do pedido e depois de cada envio.
- Item lançado pelo tablet vem com `source: "autoatendimento"` e sem `launchedBy`.

## 7. Lançar itens

**`POST /v1/device/order/launch`** (auth: `deviceToken`; header `Idempotency-Key`)
```json
{ "items": [ { "productId": 877, "quantity": 2, "note": "sem cebola", "answers": [] } ] }
```

- Não leva `type`, `number` nem `customerName`: o pedido vai sempre para a mesa cadastrada no aparelho. Mesa livre é
  aberta.
- Cada item, a `Idempotency-Key`, a resposta e os erros são iguais aos de `POST /v1/orders/launch` (guia do garçom, §10).
- Decida pelo status HTTP e por `notLaunched`:

| Resposta | O que fazer |
|---|---|
| `200`, `notLaunched` vazio | Pedido enviado |
| `200`, `notLaunched` com itens | Mostrar o que não entrou e mantê-lo no carrinho |
| `422 business` | Nada entrou: manter o carrinho e pedir ao cliente que chame o garçom |
| `503` ou sem resposta | Reenviar com a **mesma** chave |
| `401 device_invalid` | Voltar ao pareamento |

- Os textos de `warnings` e `message` falam de impressora e são para a equipe: não mostre ao cliente. O caixa recebe o
  aviso sozinho quando a impressão falha.
- Depois do primeiro pagamento da mesa no caixa, o lançamento é recusado com `422 business`.

## 8. Item que não imprime (aviso do time do PDV)

- O item que não imprimir na produção não entra no pedido. Se nada imprimiu: `422 business`.
- `notLaunched` vem sempre no `200` (`[]` quando tudo entrou). Cada item traz `productId`, `productName`, `quantity`,
  `note`, `answers` e `reason`.
- Grupo sem impressora configurada: o item **é** lançado, mas não será impresso. `notLaunched` vem vazio, com aviso em
  `production.warnings` e `production.status` `failed`. Não decida pelo `production.status`.
- Tentar de novo depois de `422` ou de `notLaunched`: chave **nova**, só com o que faltou.

## 9. Chamar o garçom (aviso do time do PDV, onde é a §8)

**`POST /v1/device/waiter-call`** (auth: `deviceToken`)
```json
// requisição
{ "reason": "pedir_conta" }
// 200
{ "tableNumber": 5, "reason": "pedir_conta" }
```

| `reason` | Texto para o cliente |
|---|---|
| `chamar_garcom` | Chamar o garçom |
| `pedir_conta` | Pedir a conta |
| `limpar_mesa` | Limpar a mesa |

- O chamado sai na impressora da conta e aparece na tela do caixa. A mesa é a do cadastro do aparelho.
- Funciona com a mesa livre, sem pedido.
- `200` = chamado registrado. O tablet não fica sabendo se já foi atendido.
- `pedir_conta` só avisa a equipe: não fecha a mesa nem muda o pedido.
- Cada chamada imprime de novo, inclusive o reenvio: desabilite o botão enquanto espera a resposta.
- Erros: motivo ausente ou fora da tabela, `400 validation`; Food desativado no Reasy, `422 business`; `503` ou sem
  resposta, tente de novo; `401 device_invalid`, volte ao pareamento.
