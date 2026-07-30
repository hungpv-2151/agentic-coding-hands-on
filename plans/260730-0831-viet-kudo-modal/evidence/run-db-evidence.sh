#!/usr/bin/env bash
#
# Run both SQL evidence suites and turn them into a MEANINGFUL exit code.
#
# psql without ON_ERROR_STOP exits 0 whatever happens, and these suites
# deliberately provoke errors (every "permission denied" is a pass). So a bare
# run proves nothing. This script asserts that each expected outcome actually
# appeared, and fails if any is missing — including the ones that must fail.
#
#   ./run-db-evidence.sh            # expects `npx supabase start` already up
#
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
DB_CONTAINER="${DB_CONTAINER:-supabase_db_agentic-coding-live-demo}"

cd "$ROOT" || exit 1

run_suite() {
  SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql" npx supabase db reset >/dev/null 2>&1
  docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres < "$1" 2>&1
}

fail=0
assert_in() { # assert_in <haystack-file> <needle> <label>
  if grep -qF -- "$2" "$1"; then
    echo "  ✓ $3"
  else
    echo "  ✗ $3  (missing: $2)"
    fail=1
  fi
}

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "== RLS / anonymity suite =="
run_suite "$HERE/verify-kudos-rls.sql" > "$tmp/rls.txt"
assert_in "$tmp/rls.txt" 'new row violates row-level security policy for table "kudos"' 'forged sender_id rejected'
assert_in "$tmp/rls.txt" 'violates check constraint "kudos_no_self"'                    'self-kudo rejected'
assert_in "$tmp/rls.txt" 'permission denied for view kudos_feed'                        'anon cannot read the feed'
assert_in "$tmp/rls.txt" 'permission denied for table profiles'                         'anon cannot read the directory'
assert_in "$tmp/rls.txt" 'A Kudo may carry at most 5 hashtags'                          'hashtag ceiling enforced'
assert_in "$tmp/rls.txt" 'kudo_images_position_range'                                   'image ceiling enforced'
assert_in "$tmp/rls.txt" 'permission denied for table hashtags'                         'hashtags.created_by withheld (leak #4)'
assert_in "$tmp/rls.txt" 'Một người ẩn danh'                                            'anonymous kudo masked in feed'

echo "== submit_kudo RPC suite =="
run_suite "$HERE/verify-submit-rpc.sql" > "$tmp/rpc.txt"
assert_in "$tmp/rpc.txt" 'permission denied for function submit_kudo'                   'anon cannot call the RPC'
assert_in "$tmp/rpc.txt" 'A Kudo may carry at most 5 hashtags'                          'over-cap submit rolls back'
assert_in "$tmp/rpc.txt" 'done'                                                         'suite ran to completion'

# Positive masking assertion, asked of the database directly rather than grepped
# out of formatted psql output — a character-class over Vietnamese text is not
# portable across locales, and a grep that errors would read as a pass.
echo "== masking assertion (direct query) =="
mask=$(docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres -tAc "
  select coalesce(bool_and(sender_id is null and sender_name is null), false)
  from public.kudos_feed where is_anonymous;" 2>&1 | tr -d '[:space:]')

signed=$(docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres -tAc "
  select coalesce(bool_and(sender_id is not null and sender_name is not null), false)
  from public.kudos_feed where not is_anonymous;" 2>&1 | tr -d '[:space:]')

if [ "$mask" = "t" ]; then
  echo "  ✓ every anonymous row masks sender_id AND sender_name"
else
  echo "  ✗ an anonymous row exposed a sender (got: '$mask')"
  fail=1
fi

# The inverse matters just as much: blanket masking would also return 't' above.
if [ "$signed" = "t" ]; then
  echo "  ✓ signed rows still resolve their sender (masking is conditional)"
else
  echo "  ✗ signed rows lost their sender (got: '$signed')"
  fail=1
fi

echo "== login domain + roster suite (2026-07-30 fix) =="
run_suite "$HERE/verify-login-domain-and-roster.sql" > "$tmp/login.txt"
assert_in "$tmp/login.txt" 'violates check constraint "profiles_email_is_sunner"' 'non-Sun address cannot enter the roster'
# The reported symptom: a freshly-logged-in Sunner must find colleagues.
if grep -A2 'recipients_found' "$tmp/login.txt" | grep -qE '^ +[1-9][0-9]*$'; then
  echo "  ✓ recipient search returns colleagues after first login (was 0)"
else
  echo "  ✗ recipient search still returns nothing after first login"
  fail=1
fi
# And the roster must not have grown — first login LINKS, it does not duplicate.
before=$(grep -A2 'before_login' "$tmp/login.txt" | grep -oE '^ +[0-9]+$' | head -1 | tr -d ' ')
after=$(grep -A2 'after_login'  "$tmp/login.txt" | grep -oE '^ +[0-9]+$' | head -1 | tr -d ' ')
if [ -n "$before" ] && [ "$before" = "$after" ]; then
  echo "  ✓ first login links to the roster row instead of duplicating it ($before -> $after)"
else
  echo "  ✗ roster grew on first login ('$before' -> '$after')"
  fail=1
fi

# A non-Sun account may exist in auth.users (Supabase creates it during the code
# exchange) but must never reach the roster.
if grep -A2 'auth_row_exists' "$tmp/login.txt" | grep -qE '^ t +\| f$'; then
  echo "  ✓ rejected address has an auth row but NO roster row"
else
  echo "  ✗ rejected address reached the roster"
  fail=1
fi

if [ "$fail" -eq 0 ]; then
  echo "DB EVIDENCE: PASS"
else
  echo "DB EVIDENCE: FAIL"
fi
exit "$fail"
