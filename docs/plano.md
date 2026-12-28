# Plano

Decidido: só Android; o pedido vai direto para a cozinha, sem o garçom aprovar. O que a API não manda fica
escondido no app, sem dado inventado.

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Base | Projeto, visual Reasy, pareamento, login provisório, escolha da mesa, ajustes com PIN, descanso | feita |
| 2. Cardápio | Início, grupos, produtos e detalhe do produto com perguntas | feita |
| 3. Pedido | "Meu pedido", revisão, envio e confirmação | |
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
- Sem o painel "Meu pedido" (etapa 3), a grade usa três colunas; com ele, volta a duas.
- O botão "Adicionar" entra na etapa 3, no rodapé do produto, junto com a cobrança das perguntas obrigatórias.
