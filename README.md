# Tradutor Kriolu (ALUPEC) — Variante de Santiago

[![Deploy](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel)](https://tradutor-kriolu-alupec.vercel.app) [![GitHub](https://img.shields.io/badge/github-cc--cardoso%2Ftradutor--kriolu-181717?logo=github)](https://github.com/cc-cardoso/tradutor-kriolu)

**Aplicação em produção:** https://tradutor-kriolu-alupec.vercel.app  
**Repositório:** https://github.com/cc-cardoso/tradutor-kriolu

Plataforma web inspirada na ergonomia do **Google Tradutor**, dedicada exclusivamente à língua cabo-verdiana (**variante de Santiago / Badiu**) com normalização ortográfica oficial **ALUPEC** em tempo real e análise morfossintática transparente.

Desenvolvido no âmbito da unidade curricular **Laboratório de Projeto Multimédia II** (3.º Ano, 2026/27 — FCT / Universidade de Cabo Verde), seguindo a metodologia *EM OBRA*.

## 1. Fundamentação Legal e Bibliográfica
- **Constituição da República de Cabo Verde (Art. 9.º):** Promoção das condições para a oficialização da língua materna cabo-verdiana.
- **Decreto-Lei n.º 67/98 e Decreto-Lei n.º 8/2009:** Aprovação e institucionalização oficial do **ALUPEC** (Alfabeto Unificado para a Escrita do Cabo-verdiano).
- **Referências Linguísticas:**
  - **LANG, Jürgen (Org.) (2012).** *Dicionário do Crioulo da Ilha de Santiago (Cabo Verde)*. Tübingen: Gunter Narr Verlag.
  - **QUINT, Nicolas (1999).** *Dicionário Caboverdiano-Português (Variante de Santiago)*. Lisboa: Verbalis.
  - **VEIGA, Manuel (1995).** *Introdução à Gramática do Crioulo*. Praia: ICLD.
  - **VEIGA, Manuel (2002).** *O Caboverdiano em 45 Lições*. Praia: INIC.
  - **LOPES DA SILVA, Baltasar (1957).** *O Dialecto Crioulo de Cabo Verde*. Lisboa: Imprensa Nacional.
  - **BAPTISTA, Marlyse (2002).** *The Syntax of Cape Verdean Creole: The Sotavento Varieties*. Amsterdam: John Benjamins.

## 2. Instalação e Execução
```bash
# 1. Instalar dependências
npm install

# 2. Criar schema e povoar base de dados SQLite com léxico referenciado
npm run db:init

# 3. Correr a bateria de 50 testes da Prova de Conceito (M2)
npm test

# 4. Correr os testes de composição de frases e idempotência ALUPEC (M3)
npm run test:frases

# 5. Correr testes de robustez e latência (M4)
npm run test:falhas

# 6. Correr os testes de composição Português -> Kriolu (M5)
npm run test:pt-kriolu

# 7. Correr os testes de ingestão automática do léxico
npm run test:import

# 8. Arrancar o servidor web (http://localhost:3000)
npm start
```

## 3. Motor de Tradução
O motor mantém uma abordagem **determinística e auditável**, sem LLMs externos:

1. **Nível 1 — Expressão completa:** procura a frase exata no léxico (grafia oficial ou variantes informais registadas) antes de aplicar qualquer regra.
2. **Nível 2 — Composição gramatical:** resolve cada token com classe gramatical e fonte; o `CompositorFrases` constrói Português com sujeito, negação (`ka`), progressivo (`sta`), presente (`ta`), passado (`dja`/`ba`), posse (`nha`), preposições, concordância básica de número e pontuação; o `CompositorKriolu` constrói Kriolu a partir de Português com clíticos, partículas aspectuais, cópula `sta` e verbos em forma ALUPEC.
3. **Nível 3 — Fallback:** sugere formas próximas através da Distância de Levenshtein (máx. 3 edições).

A normalização ALUPEC é **idempotente**: formas já oficiais (`trabadju`, `dja`, `kre`, `kume`, `oji`, `kriolu`, ...) são protegidas e nunca reescritas pelas regras fonéticas. O léxico atual tem **225 entradas** cobrindo palavras funcionais, números, dias, família, comida, casa, escola, trabalho, viagens, saúde, serviços e expressões completas.

## 4. Publicação (GitHub + Vercel)

O projeto é uma aplicação Express/Vanilla JS sem build step. Em produção (Vercel), a base SQLite é criada automaticamente em `/tmp` a partir de `database/schema.sql` e `database/seed.sql` no primeiro arranque da função serverless, pois o sistema de ficheiros do projeto é só de leitura.

```bash
# Repositório GitHub (já existente)
git remote -v
git add .
git commit -m "Preparar deploy Vercel e publicar projeto"
git push origin main

# Deploy na Vercel (CLI)
npm i -g vercel
vercel login
vercel --prod
```

O projeto Vercel está ligado a este repositório. **Qualquer push na branch `main` cria automaticamente um novo deploy de produção.** O deploy manual via CLI (`vercel --prod`) continua disponível para situações pontuais.

`vercel.json` encaminha todos os pedidos para `src/server.js`, que exporta um handler `@vercel/node`. O Express continua a servir `public/` (HTML, CSS, JS e logótipo) e as rotas `/api/*`.

Variáveis de ambiente:
- `DB_PATH` — opcional; permite indicar outro caminho para a base SQLite (em local, por omissão, `database/kriolu_alupec.sqlite`).
- `GITHUB_SUGESTOES_TOKEN` e `GITHUB_SUGESTOES_REPO` — opcionais; quando definidos na Vercel, cada sugestão anónima é também registada como issue no repositório indicado (persistência para revisão lexicográfica). Nenhum dado pessoal é recolhido, em conformidade com a CNPD-CV.

## 5. Melhorias de UX

- Tradução em tempo real com *debounce* e cancelamento de pedidos antigos (`AbortController`).
- Partilha de traduções pela URL (`?q=...&direcao=...`).
- Histórico local de consultas (apenas neste navegador; sem dados pessoais), atualizado imediatamente após cada tradução.
- Tecla **Enter** submete a tradução e guarda a consulta; **Shift+Enter** insere nova linha.
- Entrada por voz quando o navegador suporta Web Speech API (botão 🎙 no rodapé do painel de origem).

A bateria completa pode ser validada localmente com os comandos acima; em cada push para `main`, a Vercel executa um deploy de produção com as verificações de build. Um workflow de GitHub Actions está previsto, mas requer um token com o scope `workflow` para ser versionado neste repositório.

## 6. Alimentação automática do léxico

`data/lexico.csv` é a **fonte canónica** das 225 entradas (uma linha por palavra/expressão), com as colunas `variante_codigo,fonte_sigla,kriolu_alupec,grafias_informais,portugues,classe_gramatical,exemplo_uso`.

```bash
# 1. Editar data/lexico.csv (nova palavra, nova grafia informal, nova fonte)
# 2. Validar e gerar a migração
npm run db:import

# 3. Recriar a base com a migração e correr todas as baterias
npm run db:init
npm run test:import

# 4. Publicar — o push em main gera deploy automático na Vercel
git add data/lexico.csv database/migrations
git commit -m "Adicionar entradas ao léxico"
git push
```

O `ImportadorLexico` (`src/models/ImportadorLexico.js`) valida cabeçalho, campos obrigatórios, variante, fonte bibliográfica, duplicados e colisões de grafias informais; quando deteta alterações, cria um ficheiro `database/migrations/NNNN_importar_lexico.sql` idempotente. `database/init.js` aplica essas migrações por ordem alfabética após `schema.sql` e `seed.sql`, tanto em local como no *cold start* da Vercel.

Regras importantes:
- **Novas formas oficiais** — acrescentar uma linha ao CSV com uma fonte de `fontes_referencia`.
- **Novos formatos/grafias informais** — preencher `grafias_informais` com valores separados por vírgula na entrada existente (ex.: `tcheu,txeu`); não criar uma entrada duplicada.
- **Novas regras fonéticas ALUPEC** — acrescentar uma linha a `regras_alupec` em `database/seed.sql` com `padrao_informal`, `substituicao_alupec`, `fundamento_teorico` e `ordem_aplicacao`; o `NormalizadorALUPEC` lê-as da base, sem alteração de código.
- A decisão linguística é sempre humana: o importador apenas automatiza o encaminhamento e a validação, nunca substitui o motor determinístico por IA opaca.

## 7. Entrega do Marco 2 (M2) — Blueprint, CT-01, declaração de IA e direitos

A pasta [`entrega-m2/`](entrega-m2/README.md) reúne os artefactos de submissão do Marco 2 (31/12/2026):

- [`BLUEPRINT_M2.pdf`](entrega-m2/BLUEPRINT_M2.pdf) (3 páginas) — matriz revista de regras, fontes, exemplos e exceções; esquema SQLite revisto; responsabilidades das classes; clarificação dos **50 termos do CT-01 (M2)** face aos **200–300 de M3** (225 entradas atuais); declaração de IA; fontes, direitos e ética. O documento M1 [`docs/ARQUITETURA_M1.md`](docs/ARQUITETURA_M1.md) permanece como registo histórico.
- [`RELATORIO_CT01.pdf`](entrega-m2/RELATORIO_CT01.pdf) (4 páginas) e [`RELATORIO_CT01.md`](entrega-m2/RELATORIO_CT01.md) — evidências de execução real: **50/50 casos conformes (100%, meta ≥ 85%)**, **0 erros**, **50/50 idempotentes**, persistência confirmada (225 entradas, 10 regras, 5 fontes) e explicação das regras. Gerado por `npm run test:evidencias` a partir das regras e formas oficiais lidas do SQLite, sem alterar `tests/poc_50_palavras.test.js`.
- [`ct01_resultados.json`](entrega-m2/ct01_resultados.json) — registo estruturado da execução.

**Declaração de auxílio / autoria de IA:** o projeto foi desenvolvido **com auxílio de inteligência artificial generativa** — o assistente de programação **OpenCode (modelo Big Pickle)** — na escrita e revisão do código, dos testes, das migrações, da documentação e dos PDFs de entrega; parte do código e da documentação foi, portanto, **produzida com participação de IA**, sob supervisão e revisão do autor **César Augusto Correia Cardoso**, que assume a autoria e a responsabilidade integral pelo trabalho submetido. As decisões linguísticas (normas ALUPEC, fontes, entradas e exceções) foram **humanas**, confrontadas com a legislação e a bibliografia citadas, e o **motor em execução é determinístico e auditável**, sem modelos de linguagem nem APIs externas de IA. As evidências do CT-01 provêm de execução real sobre o SQLite, não de resultados simulados.

**Direitos:** o código original e os ficheiros compilados pelo autor são licenciados sob [MIT](LICENSE). As obras bibliográficas e legislativas citadas pertencem aos respetivos autores e editoras e são usadas apenas como referência e exemplos pontuais para fins académicos, sem reprodução integral de obras protegidas. Em conformidade com a CNPD-CV, não são recolhidos dados pessoais.

