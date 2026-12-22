# Entrega — Marco 2 (M2): Prova de Conceito

Pasta identificada pelo projeto **Tradutor de Kriolu — ALUPEC** para submissão do Marco 2 (LPM II, Uni-CV / FCT, 31/12/2026).

| Ficheiro | Conteúdo | Requisito PDF atendido |
| --- | --- | --- |
| `BLUEPRINT_M2.pdf` (3 páginas) | Matriz revista de regras/fontes/exemplos/exceções, esquema SQLite, responsabilidades das classes, clarificação 50 (M2) vs. 200–300 (M3), declaração de IA, fontes/direitos/ética | §03.1, §05 |
| `BLUEPRINT_M2.md` | Fonte Markdown do blueprint | §03.1 |
| `RELATORIO_CT01.pdf` (4 páginas) | Relatório CT-01 com entradas, esperado/obtido, erros, taxa de acerto, persistência e explicação das regras | §03.3, §05 |
| `RELATORIO_CT01.md` | Fonte Markdown do relatório CT-01 | §03.3 |
| `ct01_resultados.json` | Evidência estruturada gerada por execução real | §03.3 |
| `gerar_pdfs.js` | Reproduz os PDFs a partir do Markdown e do JSON | reprodutibilidade |

**Declaração de auxílio / autoria de IA:** o projeto e estes documentos foram elaborados com auxílio de IA generativa (OpenCode, modelo Big Pickle), sob revisão e responsabilidade do autor César Augusto Correia Cardoso; ver §6 do `BLUEPRINT_M2.pdf`, §7 do `RELATORIO_CT01.pdf` e §7 do `README.md`.

## Repositório e código

- `database/schema.sql` — esquema SQLite revisto (5 tabelas, FK, índices)
- `database/seed.sql` — 10 regras ordenadas, 5 fontes e léxico referenciado
- `data/lexico.csv` e `database/migrations/` — fonte canónica e migrações idempotentes
- `src/models/NormalizadorALUPEC.js` e `src/models/RepositorioDicionario.js` — núcleo linguístico do M2
- `README.md`, `AGENTS.md`, `LICENSE` — documentação, diretrizes e licença/direitos
- `tests/poc_50_palavras.test.js` — bateria de 50 termos (inalterada)
- `tests/ct01_evidencias.js` — geração de evidências contra regras reais do SQLite (`npm run test:evidencias`)

## Verificação das permissões das ligações (22/12/2026)

| Ligação | Estado | Permissão |
| --- | --- | --- |
| https://github.com/cc-cardoso/tradutor-kriolu | HTTP 200 | Repositório **público**, branch `main` |
| https://tradutor-kriolu-alupec.vercel.app | HTTP 200 | Aplicação pública, deploy automático por push |
| https://tradutor-kriolu-alupec.vercel.app/api/health | HTTP 200 | Público |
| https://tradutor-kriolu-alupec.vercel.app/api/regras | HTTP 200 | Público (10 regras ALUPEC) |
| https://tradutor-kriolu-alupec.vercel.app/logo.jpeg | HTTP 200 | Público |
