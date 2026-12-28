# O que o cardápio de mesa precisa da API do PDV

## Necessário antes de ir para clientes

1. **Acesso próprio da mesa.** Um token preso a uma mesa, sem login de colaborador, que só veja e lance nela. Hoje o
   tablet usa a sessão de um colaborador, que enxerga e lança em qualquer mesa, e o pedido sai em nome dessa pessoa.
2. **Pedido que não imprime não é lançado.** Devolver erro no `POST /orders/launch` em vez de gravar com aviso.
3. **Pedir a conta sem imprimir.** Só marcar a mesa como "pediu a conta" e avisar o caixa.

## Para completar o design

- Descrição do produto.
- Dados do restaurante: logo, foto para o descanso, horário, endereço e Wi-Fi.
- Destaques: banners, "Novidade", combos e "Combina com".
- Observação geral do pedido.
- Avaliação do atendimento.
