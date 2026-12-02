#!/bin/bash
# Verification script for EventBot v5.0 setup

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  EventBot v5.0 Setup Verification"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

cd "$(dirname "$0")"

# Check required files
REQUIRED_FILES=("index.html" "app.js" "extraction.js" "extraction_config.js" "README_V5.md" "IMPLEMENTATION_SUMMARY.md")

echo "Checking required files..."
for file in "${REQUIRED_FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "  ✅ $file"
  else
    echo "  ❌ $file (MISSING)"
  fi
done

echo ""
echo "Checking JavaScript syntax..."
JS_STATUS=0
for file in config.js db.js extraction_config.js extraction.js app.js app-dashboard.js; do
  if node --check "$file" >/dev/null 2>&1; then
    echo "  ✅ $file: syntax OK"
  else
    echo "  ❌ $file: syntax ERROR"
    JS_STATUS=1
  fi
done

echo ""
echo "Checking for old extractFromLink function..."
OLD_FUNCS=$(rg -c "async function extractFromLink\(" app.js || echo 0)
if [ $OLD_FUNCS -gt 0 ]; then
  echo "  ❌ Found $OLD_FUNCS old extractFromLink functions"
else
  echo "  ✅ No old extractFromLink functions found"
fi

echo ""
echo "Checking for extractFromLinkEnhanced calls..."
NEW_CALLS=$(rg -c "extractFromLinkEnhanced\(" app.js || echo 0)
echo "  Found $NEW_CALLS calls to extractFromLinkEnhanced"

echo ""
echo "Checking browser-safe configuration..."
CONFIG_STATUS=0
if rg -n "^[[:space:]]*[^/].*process\.env" config.js >/dev/null; then
  echo "  ❌ config.js accesses a server-only environment object"
  CONFIG_STATUS=1
else
  echo "  ✅ config.js is browser-safe"
fi

if rg -n "AIza[0-9A-Za-z_-]{20,}|private_key:[[:space:]]*['\"]" app.js app-dashboard.js >/dev/null; then
  echo "  ❌ hardcoded Google credentials found"
  CONFIG_STATUS=1
else
  echo "  ✅ no hardcoded Google credentials found"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ $JS_STATUS -ne 0 ] || [ $CONFIG_STATUS -ne 0 ]; then
  exit 1
fi

echo "  Files ready for GitHub Pages:"
echo "  - index.html"
echo "  - app.js"
echo "  - extraction.js"
echo "  - extraction_config.js"
echo ""
echo "Files to remove (run cleanup.sh):"
echo "  - server.py"
echo "  - start.command"
echo "  - TEST.html"
echo "  - *.txt (summary files)"
echo "  - v4.0_*.md (old documentation)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
