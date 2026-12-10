#!/bin/bash
# Phase 5 — seed AI_FDE.SDP_CRWD on Snowhouse (role AI_FDE_ADMIN_RL can create schemas, not databases).
# Usage: scripts/seed-snowflake.sh [connection]   (default: sfcogsops-snowhouse_aws_us_west_2)
set -uo pipefail
# 06_gl_layer is omitted: 00_core_ddl already creates the GL layer and 06 would replace the seeded tables.
# 12_calc_view is omitted: 50_seed_data.sql defines V_CALCULATED_STATEMENT for the Version x Time model.
# 21_fx_engine and 62_snowcanvas_tts are omitted: single-currency USD book; TTS needs an external access integration.
cd "$(dirname "$0")/.."
CONN="${1:-sfcogsops-snowhouse_aws_us_west_2}"
SNOW="${SNOW:-snow}"
export SF_SKIP_TOKEN_FILE_PERMISSIONS_VERIFICATION=true
FILES=(00_core_ddl 01_calc_definition 02_calc_seed 10_dce_schema 20_fx_tables 22_security_tables 25_webhook_tables 26_notifications 27_workflow_v2 28_ai_audit 29_extensibility 30_integration 50_seed_data 12b_seed_module_formulas 03_semantic_view 70_crowdstrike)
mkdir -p /tmp/sdp-uhc-seed
for f in "${FILES[@]}"; do
  [ -f "db/$f.sql" ] || { echo "skip $f (missing)"; continue; }
  if $SNOW sql -c "$CONN" --role AI_FDE_ADMIN_RL --warehouse SNOWADHOC --database AI_FDE --schema SDP_CRWD \
      --enable-templating NONE -f "db/$f.sql" > "/tmp/sdp-uhc-seed/$f.log" 2>&1; then
    echo "ok   $f"
  else
    echo "FAIL $f — see /tmp/sdp-uhc-seed/$f.log"; grep -m3 -iE "error|failed" "/tmp/sdp-uhc-seed/$f.log"
  fi
done
