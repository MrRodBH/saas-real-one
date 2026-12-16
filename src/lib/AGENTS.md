# src/lib — project rules

- Panel header identity comes only from `obterIdentidadePainel` (`nomeDoPainel` + the configuration draft's `primary_logo`, draft before published); Dados cadastrais and the builder write that same logo through the draft functions. `frame-src` is `'self'` on every document. Why: one logo source, and client navigation keeps the first document's CSP.
