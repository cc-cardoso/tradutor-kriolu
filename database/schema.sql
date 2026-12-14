-- Modelo Entidade-Relação (SQLite) — Tradutor de Kriolu (ALUPEC)
-- Fundamentado em DL 67/98, DL 8/2009, Lang (2012), Quint (1999) e Veiga (1995)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS variantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nome TEXT NOT NULL,
    descricao TEXT,
    ativa INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS fontes_referencia (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sigla TEXT NOT NULL UNIQUE,
    titulo_curto TEXT NOT NULL,
    referencia_completa TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entradas_dicionario (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variante_id INTEGER NOT NULL,
    fonte_id INTEGER NOT NULL,
    kriolu_alupec TEXT NOT NULL,
    grafias_informais TEXT,
    portugues TEXT NOT NULL,
    classe_gramatical TEXT NOT NULL DEFAULT 'substantivo',
    exemplo_uso TEXT,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (variante_id) REFERENCES variantes(id) ON DELETE CASCADE,
    FOREIGN KEY (fonte_id) REFERENCES fontes_referencia(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_dicionario_kriolu ON entradas_dicionario(kriolu_alupec);
CREATE INDEX IF NOT EXISTS idx_dicionario_pt ON entradas_dicionario(portugues);

CREATE TABLE IF NOT EXISTS regras_alupec (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variante_id INTEGER NOT NULL,
    padrao_informal TEXT NOT NULL,
    substituicao_alupec TEXT NOT NULL,
    regra_fonetica TEXT NOT NULL,
    fundamento_teorico TEXT NOT NULL,
    ordem_aplicacao INTEGER NOT NULL DEFAULT 10,
    descricao TEXT NOT NULL,
    FOREIGN KEY (variante_id) REFERENCES variantes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sugestoes_colaboradores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variante_id INTEGER NOT NULL,
    termo_kriolu TEXT NOT NULL,
    traducao_portugues TEXT NOT NULL,
    contexto_uso TEXT,
    estado TEXT NOT NULL DEFAULT 'pendente' CHECK (estado IN ('pendente', 'aprovada', 'rejeitada')),
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (variante_id) REFERENCES variantes(id) ON DELETE CASCADE
);
