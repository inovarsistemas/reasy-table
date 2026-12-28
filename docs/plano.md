# Plano

Decidido: só Android; o pedido vai direto para a cozinha, sem o garçom aprovar. O que a API não manda fica
escondido no app, sem dado inventado.

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Base | Projeto, visual Reasy, pareamento, login provisório, escolha da mesa, ajustes com PIN, descanso | feita |
| 2. Cardápio | Início, grupos, produtos e detalhe do produto com perguntas | feita |
| 3. Pedido | "Meu pedido", revisão, envio e confirmação | feita |
| 4. Conta | Itens da mesa em tempo real, taxa de serviço, "Pedir a conta" | |
| 5. Uso na mesa | Travar o tablet no app, voltar sozinho ao descanso, limpar o pedido entre clientes | |
| 6. Extras | Mais, banners e avaliação, conforme a API permitir | |

## A decidir

- **"Pedir a conta" pode imprimir?** Hoje a única rota (`POST /orders/{uuid}/bill`) já imprime a conferência no caixa.
- **Falha de impressão:** regra pedida para os apps: se o pedido não imprime, ele não é lançado e o app mostra o erro.
  Depende do PDV, que hoje grava o pedido antes de imprimir.

## Cardápio: diferenças do design

- Sem banner, "Peça novamente", "Combina com", descrição e selos: a API não manda esses dados.
- O Início mostra os mais pedidos (quando o PDV já tem) e os grupos.

## Pedido: como o envio funciona

- A chave do envio (`Idempotency-Key`) é gravada no aparelho antes de o pedido sair. Sem resposta, o pedido trava e
  "Tentar de novo" repete a mesma chave e o mesmo corpo: o PDV não lança em dobro, nem se o app fechar no meio.
- Recusado pelo PDV (4xx): nada foi lançado, o pedido destrava e o cardápio recarrega.
- Gravado mas não impresso: a tela pede para chamar o garçom e diz para não pedir de novo. Vira erro quando o PDV
  passar a recusar o que não imprime.
- Pedido travado sem solução: a equipe apaga em Ajustes, depois de conferir no PDV.
- Os preços são conferidos de novo na revisão. Trocar de mesa ou parear de novo apaga o pedido em montagem.
- Em tela com menos de 1100 dp, "Meu pedido" vira uma barra embaixo do cardápio.

Diferenças do design: sem número do pedido, "Observação do pedido", "Que tal adicionar?" e "Para a sobremesa" (a API
não tem). "Ver conta" e o valor da mesa entram com a etapa 4.
