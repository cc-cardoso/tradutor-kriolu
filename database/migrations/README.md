# Migrações append-only do léxico

Esta pasta guarda migrações SQL geradas por `npm run db:import` a partir de
`data/lexico.csv`. Cada ficheiro segue o padrão `NNNN_importar_lexico.sql` e é
aplicado por `database/init.js` **depois** de `schema.sql` e `seed.sql`, por
ordem alfabética.

Regras:

1. Nunca editar uma migração já publicada — criar uma nova.
2. Toda a entrada deve indicar uma fonte existente em `fontes_referencia`.
3. O push em `main` publica a migração automaticamente na Vercel.
4. Formas oficiais em ALUPEC são preservadas pelo motor; grafias informais
   devem ir no campo `grafias_informais` do CSV, não numa nova linha.
