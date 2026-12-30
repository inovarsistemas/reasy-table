# Plano

Decidido: só Android; o pedido vai direto para a cozinha, sem o garçom aprovar. O que a API não manda fica
escondido no app, sem dado inventado.

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Base | Projeto, visual Reasy, pareamento com a mesa, ajustes com a senha da Inovar, descanso | feita |
| 2. Cardápio | Início, grupos, produtos e detalhe do produto com perguntas | feita |
| 3. Pedido | Carrinho, revisão, envio e confirmação | feita |
| 4. Conta | Consumo da mesa, taxa de serviço e total | feita |
| 5. Uso na mesa | Travar o tablet no app, voltar sozinho ao descanso, limpar o pedido entre clientes | trava pronta, falta o resto |
| 6. Extras | Mais, banners e avaliação, conforme a API permitir | |

## Acesso do tablet

Contrato em `docs/guia-tablet.md`: `deviceToken` em todas as rotas e a mesa cadastrada no aparelho.

- **Ajustes** (trocar de mesa, apagar o pedido em montagem, desconectar, sair do app) pedem só a senha de um
  colaborador. O PDV confere (`POST /v1/session`, sem `collaboratorId`) e o tablet encerra a sessão em seguida. Cinco erros travam por 1 minuto.
- **Reserva:** se o PDV não puder conferir (fora do ar, sem liberar a rota), o mesmo campo aceita a senha da Inovar,
  conferida no aparelho com o hash do pareamento (`modules/argon2`, biblioteca argon2kt). Sem pareamento, só ela existe.
- **Sem tempo real:** o app confere o PDV a cada 30 s e a versão do catálogo a cada 60 s.
- Pareamento de versão anterior (canal do garçom) é apagado ao abrir: o tablet precisa parear de novo.

## Trava do tablet

- Usa o lock task do Android com o app como dono do dispositivo (README, "Travar o tablet no app"). Sem ser o dono, o
  Android só fixa a tela e qualquer um sai com um gesto; por isso o app não usa essa fixação e os ajustes avisam.
- O hash da senha da Inovar fica no aparelho mesmo sem pareamento: se o PDV revogar um tablet travado, a tela de
  pareamento ainda deixa a equipe sair com a senha. Nunca pareado não trava, porque não haveria senha para sair.

## Cardápio: diferenças do design

- A busca procura no cardápio inteiro (`search` do PDV: nome ou referência, sem acento). Escolher um grupo ou ir ao
  Início limpa a busca.
- Sem "Peça novamente", "Combina com" e selos: a API não manda esses dados. A descrição é o `observation` do
  catálogo (observação do cadastro): três linhas no Cardápio, duas no carrinho, inteira na
  janela do produto.
- Todo produto abre na mesma janela por cima do cardápio, com ele à esquerda. Sem perguntas, à direita ficam só a
  quantidade e a observação. Com perguntas, uma por passo à direita, com o progresso em cima,
  cada resposta num cartão. Sem a obrigatória não avança; na escolha única,
  responder já vai para o próximo. O último passo é a quantidade com a observação, no meio do espaço. Só fecha no X,
  para um toque fora não perder as respostas. No modo só cardápio as perguntas aparecem todas.
- No Cardápio a foto cobre o quadro e passeia pela parte cortada, para aparecer inteira: a mais alta, de baixo para cima e
  de volta; a mais larga, de um lado ao outro. Todas juntas, e só com o cardápio na tela. A foto
  das janelas de produto e da sugestão também.
- No Cardápio os grupos da coluna vêm em sequência: rolar até o fim de um entra no próximo, e a marca na coluna acompanha.
  Uma linha com o nome separa cada grupo do anterior.
  Tocar num grupo pula para ele. Só o grupo da vez e os vizinhos carregam. Não passa de uma categoria para outra (Bebidas).
- O Início é só dos banners do restaurante. Sem nenhum, mostra um convite com "Ver cardápio".

## Pedido: como o envio funciona

- A chave do envio (`Idempotency-Key`) é gravada no aparelho antes de o pedido sair. Sem resposta, o pedido trava e
  "Tentar de novo" repete a mesma chave e o mesmo corpo: o PDV não lança em dobro, nem se o app fechar no meio.
- Recusado pelo PDV (4xx): nada foi lançado, o pedido destrava e o cardápio recarrega. O texto do PDV é para a equipe,
  então a tela mostra o dela e pede para chamar o garçom.
- **Item que não imprime não entra no pedido.** Nada imprimiu: 422, como acima. Parte imprimiu: 200 com `notLaunched`;
  um aviso mostra o que não entrou, e isso continua no carrinho, para ir com uma chave nova. O app casa pelo `productId`,
  observação e respostas. Sem certeza, não devolve ao pedido, para o cliente não pedir em dobro.
- Grupo sem impressora: o item é lançado e o PDV avisa a equipe. O tablet trata como enviado e não mostra o aviso.
- **Enviado:** o carrinho fecha, o cliente volta para onde estava e um toast diz "Pedido enviado com sucesso" por 4 segundos.
- Pedido travado sem solução: a equipe apaga em Ajustes, depois de conferir no PDV.
- Os preços são conferidos de novo na revisão. Trocar de mesa ou parear de novo apaga o pedido em montagem.
- Depois de cada item novo, uma janela pergunta: "Continuar pedindo" volta ao último cardápio aberto e "Enviar pedido" abre o
  carrinho, onde o cliente confere e envia. Com sugestão, vem depois da resposta dela.
- **Sugestão** (`suggestedProductId`): oferecida depois que o item entra no pedido, só se o sugerido estiver no cardápio. Aceita, entra com
  uma unidade; com perguntas, abre a janela dela. Aparece numa
  janela grande, com a foto no topo (em movimento, como no Cardápio), a descrição, o preço e os botões Não e Sim. O item sugerido não oferece outro, e editar um item também não.
- O carrinho abre pela direita, por cima da tela da vez, da borda até o menu lateral; tocar no menu lateral fecha. O botão de carrinho, o
  primeiro dos três do topo, abre e mostra o número de itens; com um envio a confirmar, mostra "!".
- Layout do carrinho: faixa laranja com o título, "Limpar carrinho" (pede confirmação) e o X de fechar; itens em
  cartões, com Editar e Remover; no rodapé, o total, "Adicionar mais itens" (vai para o Cardápio) e "Enviar pedido". No
  rodapé dos painéis a ação principal é o laranja cheio e a outra é só contorno; verde fica para avisos de sucesso. O couvert artístico do
  modelo ficou de fora: a API não manda esse valor.

Diferenças do design: sem número do pedido, "Observação do pedido", "Para a sobremesa" (a API
não tem).

## Comanda

- O Reasy diz o modo do tablet (`docs/comanda-api.md`): mesa, comanda ou só cardápio. Sem a rota, o app segue só com a mesa.
- No modo comanda, **Enviar pedido** e o botão **Conta** abrem a câmera para ler o QR da comanda. O envio sai assim que
  a comanda é lida, sem confirmar o número; o Reasy grava nela a mesa do tablet. A Conta mostra só o consumo dela.
- No modo só cardápio somem adicionar, carrinho, conta e garçom.
- Os Ajustes do tablet mostram o modo que o Reasy informou.
- Envio sem resposta: "Tentar de novo" repete a mesma comanda, sem ler outra.
- Fechar a Conta esquece a comanda. A câmera esquecida aberta fecha em 1 minuto.

## Conta: diferenças do design

- "Pedir a conta" só avisa a equipe (`waiter-call`): não fecha a mesa nem muda o pedido.
- Sem o total por grupo: os itens do pedido não trazem o grupo. No lugar, subtotal, taxa de serviço e desconto.
- Itens cancelados no caixa não aparecem.
- Não é uma tela nem uma aba: o botão "Conta", o último dos três do topo de todas as telas do cardápio, abre o mesmo painel do
  carrinho. Itens em cartões; no rodapé, o total (com subtotal, taxa e desconto quando houver), "Pedir mais" e
  "Pedir a conta". Busca ao abrir e a cada 15 segundos enquanto está aberto (o tablet não tem tempo real).

## Chamar o garçom

- Botão entre o carrinho e a conta, em todas as telas do cardápio. Abre o mesmo painel do carrinho e da conta, com "Chamar o garçom",
  "Pedir a conta" e as opções que o restaurante cadastra; a opção com quantidade tem o − 1 + no próprio cartão, até o máximo
  dela. "Limpar a mesa" só aparece com um Reasy sem as configurações. Um 422 recarrega as opções. E "Pedir a conta" também no
  painel da conta.
- Quando a equipe é avisada, o painel fecha e aparece um aviso que some sozinho. Se não der, a janela de erro abre e o painel fica.
- Cada chamada imprime de novo: o app não reenvia sozinho, e todos os botões que chamam ficam desligados enquanto o PDV não responde.
- O tablet não sabe se o chamado foi atendido, então só diz que a equipe foi avisada.

## Configurações do restaurante

- `GET /v1/device/settings` traz o que o restaurante cadastra no ERP (Gestor > Tablet mesas, IST-462). O app busca ao abrir, ao tocar em
  "Toque para começar", depois de um 422 no chamado e a cada minuto. Sem a rota (404), fica como antes.
- **Logo:** no canto esquerdo do cabeçalho, que ocupa a largura toda, com o menu lateral embaixo, no lugar da logo da Reasy, que fica no pé do menu, abaixo da mesa.
- **Banners:** um por vez, em todo o espaço do Início abaixo do cabeçalho. Passam sozinhos a cada 8 segundos, ou arrastando. A imagem é
  cortada para preencher, sempre pela esquerda: num tablet 1920 × 1200 o espaço é de 1716 × 1092. A descrição do cadastro aparece
  por cima, no canto inferior esquerdo, e só com a imagem na tela: sem imagem, com erro ou indisponível, não. O toque abre o produto ou o grupo. O PDV só manda o id do produto e não tem rota para ele, então o app procura no cardápio. `available: false` mostra "Produto indisponível".
- **Sobre:** no pé do menu lateral, acima da mesa, com o horário de atendimento e o Wi-Fi; sem nenhum dos dois cadastrado, não aparece. O horário só
  informa: o tablet funciona fora dele. O design tem também endereço e avaliação, que a API não manda.
- **Categorias:** ficam no menu lateral, no lugar de "Cardápio", com nome inteiro e ícone (todos os do Lucide estão no app; desconhecido
  vira `utensils`). Tocar abre o primeiro grupo da categoria; a padrão tem também "Mais pedidos" e "Promoções", no começo, e abre no primeiro da lista. Não há "Todos": a busca é que vale para o cardápio inteiro. Grupo sem
  categoria entra na padrão, e categoria sem grupo no cardápio não aparece. Sem categorias, fica "Cardápio" com todos os grupos.
- Imagens (`GET /v1/device/images/{id}`) ficam no aparelho pelo id. Pendente pergunta de novo em 4 segundos; sem imagem, em 1 minuto.

## Promoções

- "Promoções" (`category=promo`) aparece depois de "Mais pedidos", só com
  `promoCount` maior que zero.
- Produto com `originalPrice` mostra o preço antigo riscado e o novo em destaque, em qualquer lista e na tela dele.
- `isNew` mostra o selo verde "Novidade". Promoção não tem selo.
- A virada do dia não gera aviso: `useCatalogDay` recarrega o catálogo à meia-noite e de novo 10 minutos depois, para o PDV com o
  relógio atrasado.
