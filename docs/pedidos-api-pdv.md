# O que o cardápio de mesa precisa da API do PDV

## Falta esclarecer ou criar

1. **Grupos que o cliente não deve ver** (ex.: INSUMOS): hoje o catálogo manda todos.

2. **Colaboradores no tablet.** Os ajustes do tablet pedem o colaborador e a senha dele. Para isso `GET /v1/collaborators`,
   `POST /v1/session` e `DELETE /v1/session` precisam aceitar o aparelho pareado como Autoatendimento. Em
   2026-12-29 o Reasy recusa a lista: "O tablet de autoatendimento não tem login de colaborador.". Enquanto recusar, a tela
   oferece a senha da Inovar. A sessão serve só para conferir a senha e pode
   continuar sem acesso às rotas do garçom.

## Para completar o design

- Dados do restaurante: logo, foto para o descanso, horário, endereço e Wi-Fi.
- Destaques: banners, "Novidade", combos e "Combina com".
- Observação geral do pedido.
- Avaliação do atendimento.
