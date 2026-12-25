#!/usr/bin/env bash
# Corre todas as verificações de qualidade; frontend e backend em paralelo.
set -uo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.cargo/bin:$PATH"
( npm run -s contract && npm run -s typecheck && npm run -s lint && npm test --silent ) & fe=$!
( npm run -s lint:rust && npm run -s test:rust ) & be=$!
rc=0; wait $fe || rc=1; wait $be || rc=1
exit $rc
