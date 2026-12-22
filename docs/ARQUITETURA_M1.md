# Especificação de Arquitetura (M1 — registo histórico) — Tradutor Kriolu (ALUPEC)

> Nota: matriz revista, esquema SQLite atualizado, responsabilidades das 8 classes, declaração de IA e direitos encontram-se em [`entrega-m2/BLUEPRINT_M2.md`](../entrega-m2/BLUEPRINT_M2.md) / `BLUEPRINT_M2.pdf`.

## 1. Fluxo de Processamento (EM OBRA, p. 9)
`Input Utilizador (Tempo Real)` → `TradutorController` → `MotorTraducao` → `NormalizadorALUPEC` → `RepositorioDicionario (SQLite + Fontes)` → `[Fallback: MotorSugestao (Levenshtein)]` → `Resposta Explicável`

## 2. Separação de Responsabilidades (POO — EM OBRA, p. 10)
- **`NormalizadorALUPEC`**: Aplica regras fonéticas ordenadas (DL 67/98), preserva o pronome clítico `N` em maiúscula (Veiga, 1995) e protege vogais finais tónicas acentuadas (Lopes da Silva, 1957).
- **`RepositorioDicionario`**: Encapsula queries às tabelas `variantes`, `fontes_referencia`, `entradas_dicionario` e `regras_alupec`.
- **`MotorTraducao`**: Resolve expressões completas, realiza análise token a token com classes gramaticais do Kriolu e aciona sugestões de proximidade.
- **`MotorSugestao`**: Calcula a Distância de Levenshtein (máx. 3 edições).
- **`GestorContribuicoes`**: Regista sugestões anónimas da comunidade (CNPD Cabo Verde).
