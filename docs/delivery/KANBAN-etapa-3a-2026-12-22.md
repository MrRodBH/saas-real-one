# Kanban — etapa 3a isolada

## Continuidade consultada

- AGENTS.md e docs/architecture/OWNER_UI_APPROVALS.md: preservar menus, identidade e autoridade tenant.
- Memórias roadmap.md, platform/preservacao-saas.md e tenant/painel-menu-e-onboarding.md: sequência aprovada, sete etapas e temperatura manual.
- docs/architecture/impact-analysis/PR-M1-workspace-authority-revenue-operations-finalization.md: estados canônicos, motivo e escopo autorizado.
- docs/delivery/product-roadmap/pre-homologation-product-readiness/evidence/pr-m2-final-crm-operational-workflow-evidence.md: fronteira de operações existente.
- Commit 0bc0dbbf: etapa 1 concluída. Retorno do owner e print “E-mail confirmado”: etapa 2 concluída.

## Reconciliação do backlog

O backlog anterior descrevia o Kanban como não implementado, mas CrmPage já contém as sete etapas, arraste, filtros, cadastro, ficha, atividades e próxima ação. Não criar um segundo CRM. Corrigir somente a lacuna observada na leitura: o arraste para Descartado enviava uma transição sem o motivo exigido pelo servidor.

## Incremento

- Arraste para Perdido ou Descartado abre a ficha na etapa escolhida, sem gravar antecipadamente. Descarte continua exigindo motivo e atendimentos conforme o papel, no servidor.
- Mesma coluna não grava. Enquanto uma mudança está em andamento, não iniciar outro arraste.
- A mudança bem-sucedida invalida também o histórico do CRM. Fichas de leads distintos não reutilizam estado de formulário.
- Instrução na tela e FAQ atualizados. Sem mudanças no SaaS, banco, permissões ou temperatura.

## Verificação e limites

- `bun test tests/painel tests/crm`: 35 testes aprovados, incluindo quatro novos testes do Kanban.
- `bun run test:pr-m2:crm-operational-workflow-functional-completion`: cinco verificações aprovadas.
- `node run-round-54-navigation-context-specs.mjs`: aprovado.
- Round56: asserções estáticas aprovadas; a parte DOM não executa sem ROUND52_JSDOM_MODULE. A execução completa não está aprovada.
- Build após mudanças: consultar o registro mais recente antes de fechar.
- A sessão disponível é a conta da plataforma, não a conta operacional da imobiliária. Não entrar como tenant usando a conta Super Admin, não criar leads reais e não simular gravação autorizada.

## Menor lacuna e continuação

Owner: publicar e conferir no CRM com a conta da imobiliária o arraste de um lead para Descartado, o pedido do motivo e a confirmação pela ficha. Tour/vídeo, rastreamento e domínio ficam para os incrementos isolados seguintes da etapa 3. Nenhuma operação GitHub ou publicação foi executada aqui.