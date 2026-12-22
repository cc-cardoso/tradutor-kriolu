# AGENTS.md — Diretrizes de Engenharia, Linguística e Design (Tradutor Kriolu ALUPEC)

Este repositório contém o sistema **Tradutor Kriolu (ALUPEC) — Variante de Santiago**, desenvolvido no âmbito da unidade curricular **Laboratório de Projeto Multimédia II** (3.º Ano, 2026/27 — FCT / Universidade de Cabo Verde), seguindo a metodologia do caderno *EM OBRA*.

Ao editar, expandir ou refatorar qualquer parte deste projeto no **OpenCode**, respeita obrigatoriamente as regras abaixo.

---

## 1. Stack Tecnológica e Restrições de Arquitetura
- **Runtime & Backend:** Node.js + Express (`src/server.js`, `src/routes/api.js`, `src/controllers/TradutorController.js`).
- **Persistência:** SQLite (`database/kriolu_alupec.sqlite`), gerido exclusivamente através de `database/db.js` e `src/models/RepositorioDicionario.js`.
- **Frontend:** HTML5 semântico, CSS3 modular com variáveis (`public/style.css`) e JavaScript Vanilla ES6+ (`public/app.js`). Não introduzir frameworks pesados nem build steps desnecessários.
- **Paradigma:** Programação Orientada a Objetos (POO) com separação estrita de responsabilidades (*EM OBRA*, p. 10). Nunca criar classes monolíticas. Cada modelo em `src/models/` tem uma única responsabilidade:
  1. `NormalizadorALUPEC.js` — Normalização fonológica e morfossintática determinística para ALUPEC.
  2. `RepositorioDicionario.js` — Queries SQLite e junção com fontes lexicográficas.
  3. `MotorTraducao.js` — Orquestração da tradução em 3 níveis (expressão completa → palavra a palavra → fallback).
  4. `MotorSugestao.js` — Cálculo de proximidade ortográfica via Distância de Levenshtein (máx. 3 edições).
  5. `GestorContribuicoes.js` — Registo anónimo de sugestões da comunidade.
- **Proibição de IA opaca:** Nunca substituir o motor determinístico por chamadas a APIs de LLMs externos. A transparência auditável das regras é um requisito central da defesa académica. O auxílio de IA na escrita de código e documentação é declarado explicitamente no `README.md` (§7) e no `entrega-m2/BLUEPRINT_M2.md` (§6) e não se confunde com o funcionamento do motor em tempo de execução.

---

## 2. Rigor Linguístico e Base Legal (Kriolu de Santiago / ALUPEC)
Todas as regras de normalização e entradas do dicionário devem obedecer ao enquadramento oficial de Cabo Verde e à bibliografia de referência:
- **Legislação:** Decreto-Lei n.º 67/98 (aprovação experimental do ALUPEC) e Decreto-Lei n.º 8/2009 (oficialização do ALUPEC).
- **Bibliografia Base:** Manuel Veiga (*Introdução à Gramática do Crioulo*, 1995; *O Caboverdiano em 45 Lições*, 2002), Jürgen Lang (*Dicionário do Crioulo da Ilha de Santiago*, 2012), Nicolas Quint (*Dicionário Caboverdiano-Português: Variante de Santiago*, 1999), Baltasar Lopes da Silva (*O Dialecto Crioulo de Cabo Verde*, 1957) e Marlyse Baptista (*The Syntax of Cape Verdean Creole*, 2002).

### Regras Obrigatórias do Motor (`NormalizadorALUPEC.js`)
1. **Correspondência biunívoca som-letra:**
   - `t?ch` → `tx` (nunca duplicar consoantes como `ttxuba`; `tchuba` → `txuba`, `tcheu` → `txeu`).
   - `qu([ei])` → `k$1` e `c([aou])` → `k$1` (`casa` → `kaza`, `quem` → `ken`).
   - `c([ei])` → `s$1` e `ç` → `s` (`cidade` → `sidadi`, `coração` → `korason`).
   - `g([ei])` → `dj$1`, `j` → `dj` e `lh` → `dj` (`genti` → `djenti`, `ajuda` → `djuda`, `trabalho` → `trabadju`).
   - `([aeiou])s([aeiou])` → `$1z$2` (`kasa` → `kaza`, `morabesa` → `morabeza`).
   - Monotongação: `ou` → `o`, `ei` → `e`.
2. **Proteção de vogais finais tónicas:** O fechamento vocálico final átono (`o$` → `u`, `e$` → `i`) **não** pode alterar palavras terminadas em vogal tónica acentuada (`á`, `é`, `í`, `ó`, `ú`, ex.: `kafé`, `avó`, `pó`).
3. **Pronome clítico `N` maiúsculo:** Na 1.ª pessoa do singular (*eu*), o pronome sujeito escreve-se sempre em maiúscula **`N`** (`N sta ku fomi`, `N bai kaza`), inclusive antes de consoantes bilabiais (`m bai` → `N bai`).
4. **Classes gramaticais próprias do Kriolu:** Preservar categorias como `partícula aspectual` (*ta*, *sta*, *ba*, *al*), `pronome clítico` (*N*, *bu*, *el*, *nu*, *nhos*, *es*), `substantivo`, `verbo`, `adjetivo`, `advérbio` e `expressão`.

---

## 3. Diretrizes Estéticas e de UI/UX da Plataforma
Ao melhorar ou criar componentes visuais em `public/`, segue rigorosamente esta direção estética:
- **Ergonomia tipo Google Tradutor:** Duas caixas lado a lado em desktop (`Kriolu (Santiago)` ↔ `Português`), empilhadas responsivamente em mobile, com botão central circular de inversão (`⇄`), tradução automática em tempo real (debounce ~220ms) e ações rápidas (limpar, copiar tradução, copiar grafia ALUPEC).
- **Identidade Editorial Cabo-verdiana (Alto Contraste & Superfícies Sólidas):**
  - Fundo da página em tom areia/papel quente (`#F6F5F0`), caixa de origem em branco puro (`#FFFFFF`), caixa de destino em azul-ardósia suave (`#EEF3F8`) e bordas nítidas (`#CBD5E1`).
  - Cor primária Azul Atlântico Profundo (`#0B4F9F`), destaque de correção ortográfica em Terracota/Âmbar (`#B45309` / fundo `#FEF3C7`) e confirmações lexicográficas em Verde-Mar (`#0F766E`).
  - Tipografia: `Plus Jakarta Sans` / `Inter` / `system-ui` para leitura fluida e `JetBrains Mono` / `monospace` para regras fonéticas (`t?ch → tx`).
- **Transparência Pedagógica na Interface:**
  - Mostrar sempre a **análise palavra a palavra (chips morfossintáticos)** abaixo das caixas de tradução, exibindo classe gramatical, exemplo de uso e fonte bibliográfica (`Lang, 2012`, `Quint, 1999`, `Veiga, 1995`).
  - Permitir auditar as regras fonéticas aplicadas com um clique.

---

## 4. Ética e Proteção de Dados (*EM OBRA*, p. 28)
- O modal de sugestão de novas palavras (`POST /api/sugestoes`) **nunca** deve pedir nem armazenar nome, e-mail, endereço IP ou identificadores pessoais, em conformidade com a CNPD de Cabo Verde.

---

## 5. Comandos de Verificação
Antes de concluir qualquer alteração no código, executa e valida:
```bash
npm run db:init   # Recria schema.sql e povoa seed.sql
npm test          # Executa a bateria de 50 termos informais (M2 PoC)
npm start         # Arranca o servidor em http://localhost:3000
```
