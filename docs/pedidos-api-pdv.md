# O que o cardápio de mesa precisa da API do PDV

## Falta esclarecer ou criar

1. **Grupos que o cliente não deve ver** (ex.: INSUMOS): hoje o catálogo manda todos.

2. **Senha de colaborador no tablet.** Os ajustes do tablet pedem só a senha de um colaborador. Para isso `POST /v1/session`
   (corpo só com `password`, sem `collaboratorId`) e `DELETE /v1/session` precisam aceitar o aparelho pareado como
   Autoatendimento. Em 2026-12-29 o Reasy recusa: "O tablet de autoatendimento não tem login de colaborador.". Enquanto
   recusar, vale a senha da Inovar. A sessão serve só para conferir a senha e pode continuar sem acesso às rotas do garçom.
   A lista de colaboradores não é necessária.

## Para completar o design

- Dados do restaurante: logo, foto para o descanso, horário, endereço e Wi-Fi.
- Destaques: banners, "Novidade", combos e "Combina com".
- Observação geral do pedido.
- Avaliação do atendimento.
