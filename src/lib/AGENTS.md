# src/lib — project rules

- Panel header identity comes only from `obterIdentidadePainel` (`nomeDoPainel` + the configuration draft's `primary_logo`, draft before published); Dados cadastrais and the builder write that same logo through the draft functions. `frame-src` is `'self'` on every document. Why: one logo source, and client navigation keeps the first document's CSP.
- `tenants.slug` (panel path `/<slug>/admin`) is set to the ready-address label only by `definirEnderecoDaEmpresa` (both writes or neither); a stale slug in a panel URL redirects to the member's current one via `tenantPanelPath`. Why: owner wants one name for site and panel, and the slug is navigation, never authority.
