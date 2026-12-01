#!/bin/bash

# --- NATANEM ERP ROBUST DEPLOYMENT ENGINE ---
# This script ensures high availability and prevents deployment crashes.
# It uses maintenance mode and rigorous error checking.

# Exit immediately if a command exits with a non-zero status.
set -e

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "🚀 Initiating Robust Deployment in $APP_DIR..."

LOCK_FILE="/tmp/natanem_deploy.lock"

if [ -f "$LOCK_FILE" ]; then
    echo "❌ Deployment is already in progress. Lock file exists at $LOCK_FILE"
    exit 1
fi

touch "$LOCK_FILE"

DEPLOYMENT_WENT_DOWN=0

cleanup() {
    status=$?

    if [ "$status" -ne 0 ] && [ "$DEPLOYMENT_WENT_DOWN" -eq 1 ]; then
        echo "⚠️ Deployment failed. Restoring application availability..."
        ${PHP_BIN:-php} artisan up || true
    fi

    rm -f "$LOCK_FILE"
    echo "🔓 Deployment lock released."

    exit "$status"
}

# Ensure lock file is removed and the app is not left in maintenance mode.
trap cleanup EXIT

# Set HOME and COMPOSER_HOME for environments where it's missing (e.g. shell_exec)
if [ -z "$HOME" ]; then
    export HOME=$(getent passwd $(whoami) | cut -d: -f6)
fi
export COMPOSER_HOME=$HOME/.composer

# Detect best available PHP binary (prefer PHP 8.4+ if present, else fallback to system php)
PHP_BIN="php"
for candidate in \
    /opt/alt/php84/usr/bin/php \
    /usr/local/bin/alt-php84 \
    /opt/cpanel/ea-php84/root/usr/bin/php \
    /usr/local/bin/ea-php84 \
    /usr/bin/php8.4 \
    /usr/bin/php84; do
    if [ -x "$candidate" ]; then
        PHP_BIN="$candidate"
        export PATH="$(dirname "$candidate"):$PATH"
        break
    fi
done

echo "🐘 Active PHP CLI: $PHP_BIN ($($PHP_BIN -v | head -n 1))"

# ==========================================
# 1. Enter Maintenance Mode
# ==========================================
echo "🚧 Entering maintenance mode..."
$PHP_BIN artisan down || true
DEPLOYMENT_WENT_DOWN=1

# ==========================================
# 2. Pull Latest Code from GitHub
# ==========================================
echo "📥 Pulling latest code..."
git fetch origin
git reset --hard origin/main

# ==========================================
# 3. Enforce Production Environment
# ==========================================
echo "🔧 Enforcing production environment..."
sed -i 's/^APP_ENV=.*/APP_ENV=production/' .env
sed -i 's/^APP_DEBUG=.*/APP_DEBUG=false/' .env
sed -i 's|^APP_URL=.*|APP_URL=https://erp.natanemengineering.com|' .env

# ==========================================
# 4. Clean Stale Caches
# ==========================================
echo "🧹 Clearing old bootstrap/cache..."
rm -f bootstrap/cache/*.php

# ==========================================
# 5. Rebuild Composer Dependencies
# ==========================================
echo "📦 Updating dependencies..."

if ! command -v composer &> /dev/null; then
    if [ ! -f "/tmp/composer.phar" ]; then
        echo "📥 Composer not found. Downloading to /tmp..."
        $PHP_BIN -r "copy('https://getcomposer.org/installer', '/tmp/composer-setup.php');"
        $PHP_BIN /tmp/composer-setup.php --install-dir=/tmp --filename=composer.phar --quiet
        $PHP_BIN -r "unlink('/tmp/composer-setup.php');"
    fi
    COMPOSER="$PHP_BIN /tmp/composer.phar"
else
    COMPOSER="composer"
fi

# Subshell to handle fallback clean rebuild
(
  $COMPOSER install --no-dev --optimize-autoloader
) || (
  echo "⚠️ Composer install failed. Attempting a clean rebuild (purging vendor)..."
  rm -rf vendor
  $COMPOSER install --no-dev --optimize-autoloader --no-scripts
)

# ==========================================
# 6. Run Database Migrations
# ==========================================
echo "🗄️ Running database migrations..."
$PHP_BIN artisan migrate --force

# ==========================================
# 7. Atomic Optimization Cache Update
# ==========================================
echo "⚡ Updating production caches atomically..."
$PHP_BIN artisan config:cache
$PHP_BIN artisan route:cache
$PHP_BIN artisan view:cache

# ==========================================
# 8. Sync Public Assets to Web Root
# ==========================================
echo "🎨 Fetching compiled frontend assets..."
FRONTEND_RELEASE_BASE="https://github.com/GetachewAbebe/Construction_ERP/releases/download/frontend-build"
FRONTEND_ARCHIVE="/tmp/frontend-build.tar.gz"
FRONTEND_SHA_FILE="/tmp/frontend-build.tar.gz.sha256"

rm -f "$FRONTEND_ARCHIVE" "$FRONTEND_SHA_FILE"
rm -rf /tmp/frontend-build-extract

curl -fsSL --max-time 60 -o "$FRONTEND_ARCHIVE" "${FRONTEND_RELEASE_BASE}/frontend-build.tar.gz"
curl -fsSL --max-time 30 -o "$FRONTEND_SHA_FILE" "${FRONTEND_RELEASE_BASE}/frontend-build.tar.gz.sha256"

$PHP_BIN -r '
    $expected = strtolower(trim((string) file_get_contents($argv[1])));
    $actual = hash_file("sha256", $argv[2]);
    if ($expected === "" || ! hash_equals($expected, $actual)) {
        fwrite(STDERR, "Frontend build checksum mismatch.\n");
        exit(1);
    }
' "$FRONTEND_SHA_FILE" "$FRONTEND_ARCHIVE"

mkdir -p /tmp/frontend-build-extract
tar -xzf "$FRONTEND_ARCHIVE" -C /tmp/frontend-build-extract

if [ ! -f "/tmp/frontend-build-extract/build/manifest.json" ]; then
    echo "❌ Extracted frontend archive is missing build/manifest.json."
    rm -f "$FRONTEND_ARCHIVE" "$FRONTEND_SHA_FILE"
    rm -rf /tmp/frontend-build-extract
    exit 1
fi

rm -rf public/build
mv /tmp/frontend-build-extract/build public/build
rm -f "$FRONTEND_ARCHIVE" "$FRONTEND_SHA_FILE"
rm -rf /tmp/frontend-build-extract

echo "📂 Syncing public assets to web root..."

# Kill any lingering dev-server indicator in the repository folder
rm -f public/hot

# Remove stale hashed asset bundles before syncing the fresh build
rm -rf /home/natanewn/public_html/erp/build

# Sync the fresh, compiled public assets to your live web root
/bin/cp -rT "${APP_DIR}/public" /home/natanewn/public_html/erp

# Final safety sweep: make sure no dev indicator survived the copy into public_html
rm -f /home/natanewn/public_html/erp/hot

# ==========================================
# 9. Exit Maintenance Mode & Go Live
# ==========================================
echo "🌐 Bringing system back online..."
$PHP_BIN artisan up
DEPLOYMENT_WENT_DOWN=0

echo "✅ Deployment Successful! Natanem ERP is stable and live."
