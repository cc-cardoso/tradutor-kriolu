# Blueprint Revisto — Marco 2 (M2): Prova de Conceito

**Projeto:** Tradutor de Kriolu — ALUPEC (Variante de Santiago / Badiu)
**Unidade Curricular:** Laboratório de Projeto Multimédia II · 3.º ano / 5.º semestre · Uni-CV / FCT · 2026/27
**Autor:** César Augusto Correia Cardoso · **Entrega:** 31 DEZ 2026 · **Metodologia:** *EM OBRA*
**Repositório:** https://github.com/cc-cardoso/tradutor-kriolu (público, `main`)
**Aplicação:** https://tradutor-kriolu-alupec.vercel.app

## 1. Objetivo e delimitação do Marco 2

Validar o **núcleo linguístico** do projeto — `NormalizadorALUPEC` e `RepositorioDicionario` com SQLite — através de regras auditáveis, fontes verificáveis, persistência real e evidências de execução do caso de teste **CT-01**. O âmbito geolinguístico é exclusivamente a **variante de Santiago**, escrita segundo o **ALUPEC** (Decreto-Lei n.º 67/98 e Decreto-Lei n.º 8/2009). Nenhuma outra variante é implementada neste marco.

## 2. Matriz revista de regras, fontes, exemplos e exceções

As regras fonéticas são armazenadas na tabela `regras_alupec` e aplicadas por `NormalizadorALUPEC` segundo `ordem_aplicacao`, sempre depois de proteger as formas já válidas do léxico (idempotência).

| # | Padrão → ALUPEC | Condição / exemplo | Exceção ou salvaguarda | Fundamento verificável |
| --- | --- | --- | --- | --- |
| 1 | `t?ch` → `tx` | `ch`/`tch` → `tx`: `tcheu` → `txeu`, `tchiga` → `txiga` | `tchuba`/`chuva` entram pelas exceções lexicais → `txuba` (sem `ttx`) | DL 67/98, Art. 3.º |
| 2 | `qu([ei])` → `k$1` | `que`/`qui` → `ke`/`ki`: `quem` → `ken` | Forma oficial `ken` protegida pelo léxico | DL 67/98 (princípio fonológico) |
| 3 | `c([aou])` → `k$1` | `ca`/`co`/`cu` → `ka`/`ko`/`ku`: `casa` → `kaza` | `cachupa` → `katxupa` via exceção lexical | DL 67/98 (eliminação de `<c>`) |
| 4 | `c([ei])` → `s$1` | `ce`/`ci` → `se`/`si`: `cidade` → `sidadi` | Palavras já oficiais não são reescritas | DL 67/98 |
| 5 | `ç` → `s` | Cedilha eliminada: `coração` → `korason` | `korason` protegido como forma oficial | DL 67/98 |
| 6 | `g([ei])` → `dj$1` | `ge`/`gi` → `dje`/`dji`: `genti` → `djenti` | `genti` também coberto por exceção lexical | Veiga (1995); DL 67/98 |
| 7 | `(?<!d)j` → `dj` | `j` etimológico → `dj`: `ajuda` → `djuda`, `ja` → `dja` | **Não duplica `<dj>`** (lookbehind `(?<!d)`): `dja` permanece `dja` | Lopes da Silva (1957); DL 67/98 |
| 8 | `lh` → `dj` | Palatal `lh` → `dj`: `trabalho` → `trabadju`, `mulher` → `mudjer` | Formas oficiais `trabadju`/`mudjer` protegidas | Lopes da Silva (1957); Quint (1999) |
| 9 | `([aeiouáéíóú])s([aeiouáéíóú])` → `$1z$2` | `s` intervocálico com valor /z/: `kasa` → `kaza`, `morabesa` → `morabeza` | Só entre vogais (não em coda nem início) | DL 67/98 |
| 10 | `ou` → `o` | Monotongação: `pouco` → `poku`, `tchoru` → `txoru` | Ditongos em formas oficiais preservados pelo léxico | Lopes da Silva (1957); Veiga (1995) |

**Regras morfossintáticas e exceções (`NormalizadorALUPEC.js`):**

| Regra | Condição e exemplo | Fundamento |
| --- | --- | --- |
| Idempotência do léxico | Forma presente em `entradas_dicionario.kriolu_alupec` é devolvida intacta (`trabadju`, `dja`, `kre`, `kume`, `oji`) | DL 67/98; integridade do dicionário |
| Pronome clítico `N` | `n` ou `m` no início do enunciado → `N`: `n sta ku tcheu fomi` → `N sta ku txeu fomi`; `m bai` → `N bai` | Veiga (1995); DL 67/98 |
| Exceções lexicais | 35 formas aportuguesadas de alta frequência (`comer` → `kume`, `homem` → `omi`, `escola` → `skola`, `nao` → `ka`) | Lang (2012); Quint (1999) |
| Fechamento vocálico final átono | `-o` → `-u`, `-e` → `-i` (`amigo` → `amigu`, `fome` → `fomi`); **exceção:** vogal final tónica acentuada `[áéíóúâêô]` é preservada (`kafé`, `avó`, `pó`) | Lopes da Silva (1957) |

## 3. Esquema SQLite revisto

`database/schema.sql` define **5 tabelas** com integridade referencial (`PRAGMA foreign_keys = ON`), 2 índices e restrições de integridade:

| Tabela | Colunas-chave | Relações / função |
| --- | --- | --- |
| `variantes` | `id`, `codigo` (UNIQUE, ex.: `STG`), `nome`, `descricao`, `ativa` | Delimita a variante de Santiago |
| `fontes_referencia` | `id`, `sigla` (UNIQUE), `titulo_curto`, `referencia_completa` | Auditabilidade de cada entrada e regra (5 fontes) |
| `entradas_dicionario` | `id`, `variante_id` FK, `fonte_id` FK, `kriolu_alupec`, `grafias_informais`, `portugues`, `classe_gramatical`, `exemplo_uso`, `criado_em` | 225 entradas; índices em `kriolu_alupec` e `portugues`; `ON DELETE CASCADE` / `RESTRICT` |
| `regras_alupec` | `id`, `variante_id` FK, `padrao_informal`, `substituicao_alupec`, `regra_fonetica`, `fundamento_teorico`, `ordem_aplicacao`, `descricao` | 10 regras ordenadas e rastreáveis |
| `sugestoes_colaboradores` | `id`, `variante_id` FK, `termo_kriolu`, `traducao_portugues`, `contexto_uso`, `estado` CHECK, `criado_em` | Registo anónimo (sem dados pessoais) |

`database/init.js` aplica `schema.sql`, `seed.sql` e migrações append-only (`database/migrations/NNNN_*.sql`); em produção (Vercel), `database/bootstrap.js` recria a mesma base em `/tmp` no *cold start*, garantindo persistência e reprodutibilidade sem ficheiros graváveis no diretório do projeto.

## 4. Responsabilidades das classes (POO — *EM OBRA*, p. 10)

| Componente | Responsabilidade única |
| --- | --- |
| `NormalizadorALUPEC` | Normalização determinística, regras ordenadas, proteção de formas oficiais e exceções |
| `RepositorioDicionario` | Consultas SQLite com cache por variante e junção com `fontes_referencia` |
| `MotorSugestao` | Proximidade ortográfica por Distância de Levenshtein (máx. 3 edições) |
| `MotorTraducao` | Orquestração em 3 níveis (expressão completa → composição → fallback) |
| `CompositorFrases` / `CompositorKriolu` | Composição gramatical Kriolu → PT e PT → Kriolu (evolução posterior ao M2) |
| `ImportadorLexico` | Validação de `data/lexico.csv` e geração idempotente de migrações |
| `GestorContribuicoes` | Registo anónimo de sugestões (CNPD-CV) |
| `TradutorController` / `routes/api.js` / `server.js` | Interface HTTP, rotas `/api/*`, handler Express e `@vercel/node` |

Esta matriz **substitui a lista de 5 classes do blueprint M1** (`docs/ARQUITETURA_M1.md`), que ficou como registo histórico do marco anterior.

## 5. Clarificação de escala: 50 termos (M2) vs. 200–300 (M3)

- **M2 (este marco):** a prova de conceito incide sobre o **núcleo determinístico** e uma bateria de **50 exemplos validados** (CT-01), com grafias informais, formas já oficiais e exceções. O *seed* inicial previsto era de 50 termos.
- **M3 (evolução já antecipada):** o léxico foi expandido para **225 entradas** (faixa 200–300), com classes gramaticais, exemplos e fontes, além de frases, sugestões Levenshtein e contribuições anónimas. Estes elementos **não são exigidos no M2** e não substituem nem reduzem a evidência CT-01.
- O CT-01 foi executado sobre as regras e formas oficiais **lidas da base SQLite atual**, não sobre uma lista simulada, pelo que a validação é diretamente aplicável ao código em produção.

## 6. Declaração de auxílio / autoria de IA

**Declaração:** este projeto foi desenvolvido **com auxílio de inteligência artificial generativa** — o assistente de programação **OpenCode (modelo Big Pickle)** — na escrita e revisão do código-fonte, scripts de teste, migrações, documentação técnica e geração dos PDFs de entrega. Parte do código e da documentação foi, portanto, **produzida com participação de IA**, sob supervisão, revisão e validação do autor humano **César Augusto Correia Cardoso**, que assume a autoria e a responsabilidade integral pelo trabalho submetido.

| Âmbito | Participação da IA | Responsabilidade |
| --- | --- | --- |
| Código, rotas, modelos, interface, scripts e baterias de teste | Código gerado/refatorado com auxílio do assistente | Revisado, executado e validado pelo autor |
| Documentação, blueprint e relatório CT-01 | Redação assistida a partir de execuções reais | Factos, fontes e conclusões conferidos pelo autor |
| Normas ALUPEC, fontes, entradas do léxico e exceções | **Não** foram decididas pela IA | Decisão linguística humana, confrontada com DL 67/98, DL 8/2009 e bibliografia citada |
| Motor em execução (aplicação publicada) | **Sem IA** | Determinístico e auditável; nenhum LLM ou API externa é invocado em tempo de execução |

Não foram usados resultados simulados nem conteúdo gerado por IA como evidência linguística: o CT-01 foi executado contra as regras e formas oficiais persistidas em SQLite.

## 7. Fontes, direitos e proteção de dados

**Enquadramento legal:** Constituição da República de Cabo Verde (Art. 9.º); Decreto-Lei n.º 67/98 e Decreto-Lei n.º 8/2009 (ALUPEC).

**Bibliografia:** LANG, Jürgen (Org.) (2012), *Dicionário do Crioulo da Ilha de Santiago*, Gunter Narr; QUINT, Nicolas (1999), *Dicionário Caboverdiano-Português (Santiago)*, Verbalis; VEIGA, Manuel (1995), *Introdução à Gramática do Crioulo*, ICLD, e (2002), *O Caboverdiano em 45 Lições*, INIC; LOPES DA SILVA, Baltasar (1957), *O Dialecto Crioulo de Cabo Verde*, Imprensa Nacional; BAPTISTA, Marlyse (2002), *The Syntax of Cape Verdean Creole*, John Benjamins.

**Direitos:** o código original e os ficheiros de dados compilados pelo autor são disponibilizados sob licença **MIT** (`LICENSE`). Os direitos sobre as obras citadas pertencem aos respetivos autores e editoras; o projeto usa apenas referências, abreviaturas e exemplos pontuais para fins académicos, sem reprodução integral de dicionários ou texto protegido. O logótipo é material original do projeto.

**Ética / CNPD-CV:** o formulário de sugestões não recolhe nome, e-mail, IP nem qualquer identificador pessoal; o histórico permanece apenas no navegador do utilizador.

## 8. Evidências de execução e verificação das ligações

Comandos de verificação: `npm run db:init`, `npm test`, `npm run test:evidencias` e as baterias complementares (`test:frases`, `test:pt-kriolu`, `test:import`, `test:falhas`).

**CT-01 (relatório completo em `RELATORIO_CT01.md` / `RELATORIO_CT01.pdf`):** **50/50 casos conformes (100%, meta ≥ 85%)**, **0 erros**, **50/50 idempotentes**, com persistência confirmada (225 entradas, 10 regras, 5 fontes; recolhida após reabertura da base).

Ligações verificadas em 22/12/2026: repositório GitHub **público** (`200`), aplicação Vercel (`200`), `/api/health` (`200`), `/api/regras` (`200`, 10 regras), `/logo.jpeg` (`200`).
