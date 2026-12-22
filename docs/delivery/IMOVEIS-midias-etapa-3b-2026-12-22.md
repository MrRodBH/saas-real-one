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

## Exibição aprovada — 2026-12-22

Owner aprovou os quatro provedores na ficha com início pelo visitante e link alternativo. PropertyMedia só cria o quadro após clique e reinicia a escolha quando a mídia muda. O quadro aponta ao documento público isolado /midia-imovel, que valida tipo/URL e não lê dados, faz requisições ou escreve. Esse documento permite apenas a origem validada; todos os documentos anteriores (inclusive SaaS e entradas SPA) continuam com frame-src self. A exceção de frame-ancestors self é só do quadro, mantendo as demais páginas sem incorporação. Não depende de reload do catálogo nem amplia CSP das telas do SaaS. URL é escapada na apresentação e URLs inválidas retornam 400. FAQ e regras atualizadas.

Menor lacuna restante: owner publicar, salvar/reabrir links reais e conferir o vídeo e tour disponibilizados pelo provedor. Não há links reais de mídia fornecidos para testar reprodução.

## Verificação final da exibição

- 44 testes CRM/painel aprovados, incluindo política isolada dos quatro provedores e preservação das telas existentes; Round54 navegação aprovado.
- Playwright/Chromium com PropertyMedia real em /tmp/browser/property-player: sem requisições aos provedores antes do clique, carregamento de vídeo/tour pelo documento real /midia-imovel sob CSP self-only no pai, link externo seguro, URL inválida HTTP 400 e largura de celular aprovados. Provedores interceptados exclusivamente no navegador de teste: nenhum acesso externo ou reprodução real foi testado. Capturas before.png/after.png/phone.png.
- Resposta real /midia-imovel confirmou frame-src da origem validada e frame-ancestors self. Não depende de ampliar a proteção global.
- Cadastro/editor foi conferido no incremento anterior com dados controlados. Salvar/reabrir autenticado e disponibilidade dos links reais permanecem validação do owner após publicação.
