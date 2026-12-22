# Imóveis — tour e vídeo — etapa 3b isolada

## Continuidade e reconciliação

Consultados AGENTS.md, OWNER_UI_APPROVALS, memórias de preservação do SaaS, customização do site e menu do painel, evidência anterior KANBAN-etapa-3a-2026-12-22, evidência canônica PR-M2 CRM e commits 48571d19/4a791acb. Owner confirmou o Kanban e autorizou a etapa 3b.

ImoveisPage já salvava video_url, mas aceitava linhas e descartava silenciosamente todas após a primeira; preservava tour_url sem campo editável. A página pública já contém reprodutores e catalogo.functions lê ambos. A proteção websiteFramePolicy permite apenas quadros do próprio site e bloqueia esses provedores. Não afirmar etapa nova completa antes de resolver a apresentação.

## Incremento entregue

- Vídeo único opcional no cadastro (YouTube/Vimeo) e tour separado opcional (Matterport/Kuula), permitindo substituir ou apagar.
- property-media valida os provedores exatos, HTTPS, identificador, ausência de credenciais/porta e separação vídeo/tour. A validação é aplicada no editor e no contrato de gravação property-admin, sem mudar autoridade tenant.
- Projeção pública preserva Vimeo não listado e remove parâmetros de reprodução automática; mídias inseguras ou de categoria errada não são exibidas.
- FAQ atualizado. Não há migração: reutilizados os campos existentes. Nenhum imóvel real foi criado ou editado.

## Verificações

- bun test tests/crm tests/painel: 43 testes aprovados após o primeiro incremento; repetir no final.
- Chromium/Playwright em localhost com ImoveisPage real e limites controlados exclusivamente no teste /tmp/browser/imovel-midias: formulário reabre vídeo e tour sintéticos em campos separados, permite substituir tour e apagar vídeo. Nenhuma gravação, upload, conta fictícia ou chamada operacional. Captura campos.png conferida. Não prova gravação autenticada nem disponibilidade de um vídeo real.
- Verificar log de build e regressão de navegação no head final.

## Menor lacuna

Pergunta pendente ao owner: autorizar exibição dos quatro provedores dentro da ficha (exceção explícita e restrita à proteção atual) ou manter proteção e abrir somente links externos. A proteção foi mantida enquanto aguarda; não foi ampliada para o SaaS nem para visitantes sem aprovação. Depois da escolha: concluir apresentação, verificar no navegador, publicar e pedir ao owner salvar/reabrir um imóvel com links reais e conferir sua ficha pública. Etapas de rastreamento/domínio não iniciadas.
