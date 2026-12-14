# Prompts Prontos para Usar no OpenCode

Cola qualquer um destes comandos no terminal do **OpenCode** dentro da pasta `tradutor-kriolu-alupec` para evoluir o projeto mantendo o rigor linguístico e estético definido no `AGENTS.md`:

## 1. Expandir o Dicionário (de 85 para 200+ entradas referenciadas)
> "Lê o ficheiro `AGENTS.md` e `database/seed.sql`. Expande `database/seed.sql` para 200 entradas da variante de Santiago (incluindo verbos frequentes, expressões quotidianas, saudações, partículas aspectuais e substantivos), mantendo sempre `grafias_informais`, `classe_gramatical`, `exemplo_uso` em ALUPEC oficial e a `fonte_id` correta (Lang 2012, Quint 1999 ou Veiga 1995). No fim, corre `npm run db:init` e `npm test` para validar."

## 2. Refinar a Estética e Micro-interações da Plataforma
> "Lê `AGENTS.md` e os ficheiros em `public/`. Melhora o refinamento visual da interface estilo Google Tradutor mantendo a paleta Atlântico/Areia e alto contraste: adiciona suporte a atalhos de teclado (`Ctrl+Enter` para forçar tradução, `Ctrl+Shift+S` para inverter idiomas), melhora a visualização comparativa lado a lado entre a frase informal escrita e a frase oficial ALUPEC, e garante que funciona perfeitamente em ecrãs de telemóvel."

## 3. Adicionar Painel de Revisão Lexicográfica (Admin Local)
> "Seguindo o `AGENTS.md` e a separação de responsabilidades POO, cria uma vista ou modal de moderação para aprovar sugestões pendentes da tabela `sugestoes_colaboradores` e promovê-las diretamente para `entradas_dicionario` com normalização ALUPEC automática. Atualiza os testes em `tests/` e valida tudo com `npm test`."
