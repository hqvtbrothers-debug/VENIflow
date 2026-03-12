#!/usr/bin/env bash
set -euo pipefail

BASE_URL="http://localhost:5000"
COOKIE_JAR="/tmp/veniflow_cookies.txt"
rm -f "$COOKIE_JAR"

# Unique test user
EMAIL="e2e+test$(date +%s)@example.com"
PASSWORD="TestPass123!"
COMPANY="E2E Test Co"
NAME="E2E Tester"

echo "Registering user: $EMAIL"
REGISTER_RESP=$(curl -sS -c "$COOKIE_JAR" -H "Content-Type: application/json" -X POST "$BASE_URL/api/auth/register" -d "{\"companyName\": \"$COMPANY\", \"name\": \"$NAME\", \"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")
echo "Register response: $REGISTER_RESP"

# Ensure we have a session cookie
if ! grep -q "connect.sid" "$COOKIE_JAR" 2>/dev/null; then
  echo "No session cookie set after register" >&2
  exit 2
fi

# Logout then login to verify login flow
curl -sS -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X POST "$BASE_URL/api/auth/logout" || true

echo "Logging in"
LOGIN_RESP=$(curl -sS -c "$COOKIE_JAR" -H "Content-Type: application/json" -X POST "$BASE_URL/api/auth/login" -d "{\"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")
echo "Login response: $LOGIN_RESP"

# Call /api/auth/me
ME_RESP=$(curl -sS -b "$COOKIE_JAR" "$BASE_URL/api/auth/me")

echo "Auth me response: $ME_RESP"

# Simple checks
if echo "$ME_RESP" | grep -q "email"; then
  echo "E2E test passed: /api/auth/me returned user"
  exit 0
else
  echo "E2E test failed: /api/auth/me did not return user" >&2
  exit 3
fi
