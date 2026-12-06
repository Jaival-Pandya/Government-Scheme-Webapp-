#!/usr/bin/env bash
# Rebuild the ZCode Sites stage for BenefitBridge from the standalone build.
# Usage: bash /home/z/my-project/scripts/restage-site.sh
set -euo pipefail
cd /home/z/my-project

# Complete the package: static assets + public into standalone
cp -r .next/static .next/standalone/.next/
cp -r public .next/standalone/

# Trim unused runtime weight:
#  - Prisma WASM engines for databases we don't use (sqlite only) and edge/react-native runtimes
#  - musl sharp binaries (cloud is Debian glibc)
STANDALONE_NODE_MODULES=.next/standalone/node_modules
rm -f "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/*wasm-base64* \
      "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/*cockroachdb* \
      "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/*postgresql* \
      "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/*mysql* \
      "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/*sqlserver* \
      "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/wasm-compiler-edge* \
      "$STANDALONE_NODE_MODULES"/@prisma/client/runtime/react-native.js
rm -rf "$STANDALONE_NODE_MODULES"/@img/sharp-linuxmusl-x64 \
       "$STANDALONE_NODE_MODULES"/@img/sharp-libvips-linuxmusl-x64

# Fresh stage: only what runs (keep start.sh if it already exists)
rm -rf .zcode-site/stage
mkdir -p .zcode-site/stage
cp -r .next/standalone/. .zcode-site/stage/
cp db/custom.db .zcode-site/stage/seed.db

# The platform refuses .env files (Next copies the project one into standalone)
rm -f .zcode-site/stage/.env

# start.sh: foreground server on 0.0.0.0:3000, SQLite under $DATA_DIR
cat > .zcode-site/stage/start.sh <<'EOF'
#!/usr/bin/env bash
# ZCode Sites start.sh — BenefitBridge (Next.js standalone + Prisma/SQLite)
# Runs in the foreground on 0.0.0.0:3000. Dependencies are already in ./node_modules.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

export NODE_ENV=production
export PORT="${PORT:-3000}"
# Different frameworks read different variables for the bind address; set all of them.
export HOST=0.0.0.0 HOSTNAME=0.0.0.0
# The instance has 1 GB; leave headroom for non-heap memory.
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=768}"

# Writable but temporary storage (lost when the instance is recycled).
export DATA_DIR="${DATA_DIR:-$PWD/data}"
mkdir -p "$DATA_DIR"

# SQLite lives in $DATA_DIR (the package itself is read-only).
# First boot: copy the seeded database (22 schemes + demo users) into place.
export DATABASE_URL="file:$DATA_DIR/benefitbridge.db"
if [ ! -f "$DATA_DIR/benefitbridge.db" ]; then
  cp seed.db "$DATA_DIR/benefitbridge.db"
fi

exec node server.js
EOF
chmod +x .zcode-site/stage/start.sh

echo "Stage ready:"
du -sh .zcode-site/stage
find .zcode-site/stage -type f | wc -l
