# Etapa 3c — Métricas e rastreamento (2026-12-22)

Documentos usados: `AGENTS.md`, `src/lib/AGENTS.md`, memória de preservação do SaaS, `roadmap.md`,
`src/lib/tracking/*`, `src/lib/api/tenant-tracking.functions.ts`, migração `20260730010000`.

## Estado encontrado
- Marketing › Pixels e métricas já salvava Meta Pixel e Google Analytics 4; o aviso de cookies e a proteção do site já existiam.
- Só `page_view` era enviado. Nenhuma página chamava os demais eventos, e nos códigos da empresa só `page_view` estava ligado.
- O Google Tag Manager é recusado pelo servidor (executa código de terceiros); a tela mostrava apenas "Não foi possível salvar".

## Entregue (somente escopo da empresa; sem mudança de banco, de proteção ou de telas do SaaS)
- `src/lib/tracking/public-events.ts`: caminho único para eventos do visitante, respeitando o aviso de cookies; eventos anteriores à escolha aguardam e seguem a decisão.
- Eventos: ficha de imóvel vista (referência, tipo, cidade e faixa de preço), formulário enviado (ficha, contato, anuncie, lançamento, formulários do site) e cliques em WhatsApp, telefone e e-mail (botão flutuante, modelos de site, ficha, contato, lançamento).
- "Salvar e ativar" liga esses eventos pelo servidor já existente antes de ativar o código, preservando escolhas feitas na tela avançada.
- Tag Manager indicado como indisponível, com orientação para usar o Analytics 4. FAQ atualizado.

## Verificação
- `bun test tests/marketing tests/painel tests/crm`.
- Não verificado: entrega real ao Google Analytics; depende do ID de medição do owner e da publicação.

## Próxima ação do owner
Marketing › Pixels e métricas → Google Analytics 4 → colar o ID `G-...` → Salvar e ativar → Publish → abrir o site, aceitar os cookies e conferir em Analytics › Relatórios › Tempo real.

## Observação
`test:pr-m2:analytics-tracking-conversion-events-functional-completion` falha em uma checagem de texto anterior a esta etapa
(`frame-ancestors 'none'` em `src/server.ts`), substituída pela exceção do owner de 2026-12-16 para a prévia do construtor.
`src/server.ts` não foi alterado aqui; a checagem ficou desatualizada e não foi reescrita nesta etapa.
