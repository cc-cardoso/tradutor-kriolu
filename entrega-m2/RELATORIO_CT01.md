# Relatório CT-01 — Evidências de Execução Real (Marco 2)

**Projeto:** Tradutor Kriolu (ALUPEC) — Variante de Santiago · **UC:** LPM II (Uni-CV / FCT, 2026/27)
**Caso de teste:** CT-01 · **Data de execução:** 2026-12-22 · **Comando:** `npm run db:init && npm run test:evidencias`

## 1. Metodologia

- Bateria: os **50 casos** de `tests/poc_50_palavras.test.js`, sem qualquer alteração ao ficheiro de teste original.
- Execução: `NormalizadorALUPEC` instanciado com as **10 regras ordenadas** e as **225 formas oficiais** lidas da base SQLite através de `RepositorioDicionario`, não com listas simuladas em memória.
- Validação: comparação exata entre resultado esperado e obtido, seguida de verificação de **idempotência** (normalizar a saída não a altera).
- Inclui grafias já válidas em ALUPEC (`txor`, `kafé`, `avó`, `pó`, `kasa`) e exceções documentadas (vogais finais tónicas acentuadas e pronome clítico `N` maiúsculo).

## 2. Resultado global

| Indicador | Valor |
| --- | --- |
| Casos executados | 50 |
| Acertos | 50 |
| Erros | 0 |
| Taxa de acerto | **100%** (meta proposta: ≥ 85%) |
| Idempotência confirmada | 50/50 |
| Regras ALUPEC carregadas da BD | 10 |
| Formas oficiais / entradas | 225 |
| Fontes bibliográficas | 5 |

## 3. Entradas, resultados esperados/obtidos e regras aplicadas

| # | Entrada | Esperado | Obtido | Regra / fundamento | Resultado |
| --- | --- | --- | --- | --- | --- |
| 1 | tcheu | txeu | txeu | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 2 | cheu | txeu | txeu | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 3 | tchuba | txuba | txuba | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 4 | chuva | txuba | txuba | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 5 | tchiga | txiga | txiga | Dígrafo <tx> (africada palatal surda) [Decreto-Lei n.º 67/98, Art. 3.º] | OK |
| 6 | chegar | txiga | txiga | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 7 | kachupa | katxupa | katxupa | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 8 | cachupa | katxupa | katxupa | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 9 | txor | txor | txor | Forma já válida em ALUPEC (sem alteração) | OK |
| 10 | tchoru | txoru | txoru | Dígrafo <tx> (africada palatal surda) [Decreto-Lei n.º 67/98, Art. 3.º] | OK |
| 11 | kasa | kaza | kaza | Grafema <z> intervocálico [Decreto-Lei n.º 67/98] | OK |
| 12 | casa | kaza | kaza | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 13 | kumida | kumida | kumida | Forma já válida em ALUPEC (sem alteração) | OK |
| 14 | cumida | kumida | kumida | Grafema <k> antes de a/o/u [Decreto-Lei n.º 67/98 (eliminação de ambiguidade do <c>)] | OK |
| 15 | kenti | kenti | kenti | Forma já válida em ALUPEC (sem alteração) | OK |
| 16 | quente | kenti | kenti | Grafema <k> antes de e/i [Decreto-Lei n.º 67/98 (princípio fonológico)]; Fechamento vocálico final átono /i/ [Lopes da Silva (1957); DL 67/98] | OK |
| 17 | cidade | sidadi | sidadi | Grafema <s> antes de e/i [Decreto-Lei n.º 67/98]; Fechamento vocálico final átono /i/ [Lopes da Silva (1957); DL 67/98] | OK |
| 18 | coração | korason | korason | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 19 | ca | ka | ka | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 20 | nao | ka | ka | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 21 | ja | dja | dja | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 22 | ajuda | djuda | djuda | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 23 | genti | djenti | djenti | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 24 | gente | djenti | djenti | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 25 | trabalho | trabadju | trabadju | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 26 | trabaju | trabadju | trabadju | Dígrafo <dj> (africada palatal sonora) [Lopes da Silva (1957); DL 67/98] | OK |
| 27 | mulher | mudjer | mudjer | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 28 | mujer | mudjer | mudjer | Dígrafo <dj> (africada palatal sonora) [Lopes da Silva (1957); DL 67/98] | OK |
| 29 | olhar | odja | odja | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 30 | hoje | oji | oji | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 31 | amigo | amigu | amigu | Fechamento vocálico final átono /u/ [Lopes da Silva (1957); DL 67/98] | OK |
| 32 | minino | mininu | mininu | Fechamento vocálico final átono /u/ [Lopes da Silva (1957); DL 67/98] | OK |
| 33 | bonito | bunitu | bunitu | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 34 | fresco | fresku | fresku | Grafema <k> antes de a/o/u [Decreto-Lei n.º 67/98 (eliminação de ambiguidade do <c>)]; Fechamento vocálico final átono /u/ [Lopes da Silva (1957); DL 67/98] | OK |
| 35 | vento | bentu | bentu | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 36 | fome | fomi | fomi | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 37 | sabe | sabi | sabi | Fechamento vocálico final átono /i/ [Lopes da Silva (1957); DL 67/98] | OK |
| 38 | kafé | kafé | kafé | Forma já válida em ALUPEC (sem alteração) | OK |
| 39 | avó | avó | avó | Forma já válida em ALUPEC (sem alteração) | OK |
| 40 | pó | pó | pó | Forma já válida em ALUPEC (sem alteração) | OK |
| 41 | n sta ku tcheu fomi | N sta ku txeu fomi | N sta ku txeu fomi | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 42 | m bai kaza | N bai kaza | N bai kaza | Pronome clítico sujeito <N> em maiúscula [Decreto-Lei n.º 67/98; Veiga (1995)] | OK |
| 43 | n ka sabi | N ka sabi | N ka sabi | Forma já válida em ALUPEC (sem alteração) | OK |
| 44 | pouco | poku | poku | Grafema <k> antes de a/o/u [Decreto-Lei n.º 67/98 (eliminação de ambiguidade do <c>)]; Monotongação <ou> -> <o> [Lopes da Silva (1957); Veiga (1995)]; Fechamento vocálico final átono /u/ [Lopes da Silva (1957); DL 67/98] | OK |
| 45 | morabesa | morabeza | morabeza | Grafema <z> intervocálico [Decreto-Lei n.º 67/98] | OK |
| 46 | escola | skola | skola | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 47 | agua | agu | agu | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 48 | comer | kume | kume | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 49 | homem | omi | omi | Adaptação lexical informal → ALUPEC (Santiago) [Lang (2012); Quint (1999)] | OK |
| 50 | dreto | dretu | dretu | Fechamento vocálico final átono /u/ [Lopes da Silva (1957); DL 67/98] | OK |

## 4. Erros registados

Nenhum erro: 0 divergências entre resultados esperados e obtidos nos 50 casos.

## 5. Demonstração de persistência (SQLite)

Base: `/home/cesar/Desktop/dhcp/tradutor-kriolu-alupec/database/kriolu_alupec.sqlite`

| Tabela | Registos |
| --- | --- |
| `entradas_dicionario` | 225 |
| `fontes_referencia` | 5 |
| `regras_alupec` | 10 |
| `sugestoes_colaboradores` | 0 |
| `variantes` | 1 |

Consulta de verificação: `tcheu` → **txeu** (muito / muitos) com fonte **Quint (1999)**.
Após fechar e reabrir a ligação à base, a contagem de entradas mantém-se em **225** (persistência confirmada: sim).

Em produção (Vercel), `database/bootstrap.js` recria a mesma base em `/tmp` a partir de `schema.sql`, `seed.sql` e das migrações de `database/migrations/`; os dados são verificáveis em `https://tradutor-kriolu-alupec.vercel.app/api/regras` e `/api/traduzir?q=tcheu`.

## 6. Regras implementadas e explicação

As regras fonéticas são **ordenadas** e lidas da tabela `regras_alupec`; aplicam-se por ordem de `ordem_aplicacao`:

| Ordem | Padrão | Substituição | Regra | Fundamento |
| --- | --- | --- | --- | --- |
| 1 | `t?ch` | `tx` | Dígrafo <tx> (africada palatal surda) | Decreto-Lei n.º 67/98, Art. 3.º |
| 2 | `qu([ei])` | `k$1` | Grafema <k> antes de e/i | Decreto-Lei n.º 67/98 (princípio fonológico) |
| 3 | `c([aou])` | `k$1` | Grafema <k> antes de a/o/u | Decreto-Lei n.º 67/98 (eliminação de ambiguidade do <c>) |
| 4 | `c([ei])` | `s$1` | Grafema <s> antes de e/i | Decreto-Lei n.º 67/98 |
| 5 | `ç` | `s` | Substituição da cedilha <ç> por <s> | Decreto-Lei n.º 67/98 |
| 6 | `g([ei])` | `dj$1` | Dígrafo <dj> antes de e/i | Veiga (1995); Decreto-Lei n.º 67/98 |
| 7 | `(?<!d)j` | `dj` | Dígrafo <dj> (africada palatal sonora) | Lopes da Silva (1957); DL 67/98 |
| 8 | `lh` | `dj` | Evolução palatal <lh> -> <dj> | Lopes da Silva (1957); Quint (1999) |
| 9 | `([aeiouáéíóú])s([aeiouáéíóú])` | `$1z$2` | Grafema <z> intervocálico | Decreto-Lei n.º 67/98 |
| 10 | `ou` | `o` | Monotongação <ou> -> <o> | Lopes da Silva (1957); Veiga (1995) |

Regras morfossintáticas e exceções implementadas em `NormalizadorALUPEC.js`:
1. **Formas oficiais protegidas:** entradas já validadas em ALUPEC não são reescritas pelas regras fonéticas (idempotência).
2. **Pronome clítico `N` maiúsculo:** `n`/`m` em posição inicial → `N` (Veiga, 1995; DL 67/98), ex.: `m bai` → `N bai`.
3. **Exceções lexicais irregulares:** 35 formas aportuguesadas frequentes resolvidas por consulta direta (ex.: `comer` → `kume`, `homem` → `omi`, `escola` → `skola`).
4. **Fechamento vocálico final átono:** `-o` → `-u` e `-e` → `-i`, **exceto** quando a última vogal é tónica acentuada (`á, é, í, ó, ú, â, ê, ô`), preservando `kafé`, `avó`, `pó` (Lopes da Silva, 1957).

## 7. Nota de auditoria

O ficheiro legado `tests/poc_normalizacao.test.js` não faz parte dos scripts npm e falha ao esperar `n` minúsculo em `n sta ku txeu fomi`; essa expectativa contradiz a regra ALUPEC vigente (`N` maiúsculo, Veiga 1995), pelo que foi mantido inalterado e não é usado como evidência CT-01.

**Declaração de auxílio / autoria de IA:** este relatório e os scripts de evidência foram elaborados com auxílio de IA generativa (OpenCode, modelo Big Pickle), sob revisão e responsabilidade do autor César Augusto Correia Cardoso. Os valores apresentados resultam de execução real sobre a base SQLite, não de simulação; o motor de tradução em produção não utiliza IA.
