-- ═══════════════════════════════════════════════════════════════════════
-- FDF v3 — Declarative Calculation Engine (DCE) Schema
-- Meridian Spirits Company · FDF_MERIDIAN database
-- Task: v3-dce, Step 1
-- ═══════════════════════════════════════════════════════════════════════

USE DATABASE AI_FDE;
USE SCHEMA SDP_CRWD;

-- ─── BACKUP (zero-copy clone — rollback to this if DCE causes issues) ─
-- (backup clone of the source schema removed for the AI_FDE.SDP_CRWD deployment)


-- ─── V3 FORMULA STORE ────────────────────────────────────────────────
-- Supersedes DIM_CALC_DEFINITION for V3 (old table preserved as-is)
-- Fallback: account with no active formula row → v2 behaviour (is_leaf→INPUT, !is_leaf→AGG)

CREATE OR REPLACE TABLE AI_FDE.SDP_CRWD.DIM_ACCOUNT_FORMULA (
    formula_id      VARCHAR PRIMARY KEY,
    account_code    VARCHAR(20) NOT NULL,       -- FK to DIM_ACCOUNT
    version_scope   VARCHAR(30) DEFAULT 'ALL',  -- 'ALL' | specific version id
    calc_type       VARCHAR(20) NOT NULL,        -- 'INPUT'|'AGG'|'FORMULA'|'ALLOCATION'|'TIME'
    expression      VARCHAR(1000),              -- formula string, e.g. "[rev-gross] * [STAT-003]"
    time_operator   VARCHAR(20),                -- 'LAG'|'CUMULATE'|'OPENING_CLOSING' — only for TIME type
    alloc_basis     VARCHAR(200),               -- e.g. "RATIO([rev])" — only for ALLOCATION type
    sort_priority   INT DEFAULT 0,              -- topological tier (0=leaf, N=depends on tier N-1)
    formula_source  VARCHAR(20) DEFAULT 'MANUAL',  -- 'MANUAL'|'AI_SUGGESTED'|'AI_CONFIRMED'
    ai_confidence   FLOAT,                      -- 0.0–1.0 for AI_SUGGESTED rows
    is_active       BOOLEAN DEFAULT TRUE,
    notes           VARCHAR(500),
    updated_by      VARCHAR DEFAULT CURRENT_USER(),
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- ─── STAT DRIVER ACCOUNTS ─────────────────────────────────────────────
-- (Template CPG driver accounts removed: statistical accounts come from the IndustryConfig COA in 50_seed_data.sql.)
