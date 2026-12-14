#!/usr/bin/env bash
set -euo pipefail

# Run real related unit tests and collect changed browser specs from repo root.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

changes_file=$(mktemp)
cleanup() {
	for temporary in "$changes_file" "${unit_log:-}" "${unit_report:-}"; do
		if [[ -n "$temporary" ]]; then rm -f "$temporary"; fi
	done
}
trap cleanup EXIT
git diff --cached --name-only --diff-filter=ACMRD -z >"$changes_file"

unit_files=()
browser_specs=()
unit_count=0
browser_count=0
browser_changes=false
collect_all=false
full_unit=false

while IFS= read -r -d '' file; do
	case "$file" in
	apps/web/e2e/* | e2e/* | apps/web/playwright.config*.ts | playwright.config*.ts)
		browser_changes=true
		if [[ "$file" == *.spec.ts && -f "$file" ]]; then
			browser_specs[$browser_count]="$file"
			browser_count=$((browser_count + 1))
		else
			collect_all=true
		fi
		;;
	package.json | pnpm-lock.yaml | tsconfig*.json | apps/web/package.json | packages/*/package.json | apps/web/vitest.config.ts | vitest.config.ts)
		full_unit=true
		;;
	apps/web/src/test/*)
		# Shared test infrastructure (setup, helpers) relates to nearly every unit test.
		full_unit=true
		;;
	scripts/smart-test.sh | scripts/test-affected.sh | .github/workflows/ci.yml)
		unit_files[$unit_count]="$PROJECT_DIR/scripts/__tests__/smart-test-selection.test.ts"
		unit_count=$((unit_count + 1))
		unit_files[$unit_count]="$PROJECT_DIR/scripts/__tests__/smart-test-empty-selection.test.ts"
		unit_count=$((unit_count + 1))
		;;
	scripts/ci-summary.sh | scripts/lib/ci-summary-diagnostics.sh)
		unit_files[$unit_count]="$PROJECT_DIR/scripts/__tests__/ci-summary-diagnostics.test.ts"
		unit_count=$((unit_count + 1))
		;;
	apps/web/src/* | src/* | packages/* | scripts/*)
		if [[ "$file" == *.ts || "$file" == *.tsx ]]; then
			if [[ -f "$file" ]]; then
				unit_files[$unit_count]="$PROJECT_DIR/$file"
				unit_count=$((unit_count + 1))
			else
				full_unit=true
			fi
		fi
		;;
	esac
done <"$changes_file"

require_cloud_coverage() {
	echo "Complete unit suite is mandatory in cloud CI; local related coverage is insufficient."
}

# Portable (no GNU timeout on macOS): the related run is its own process group (set -m),
# so one signal to the group stops npx, vitest, its workers and any replacement it spawns.
run_pid=""
kill_group() {
	[[ -n "$run_pid" ]] || return 0
	kill -TERM -- "-$run_pid" 2>/dev/null || true
	local waited=0
	while kill -0 -- "-$run_pid" 2>/dev/null && [[ "$waited" -lt 3 ]]; do
		sleep 1
		waited=$((waited + 1))
	done
	kill -KILL -- "-$run_pid" 2>/dev/null || true
}
trap 'kill_group; exit 130' INT
trap 'kill_group; exit 143' TERM

if $full_unit; then
	require_cloud_coverage
fi
if [[ "$unit_count" -gt 0 ]]; then
	echo "Running tests related to $unit_count staged files..."
	unit_report=$(mktemp)
	unit_log=$(mktemp)
	status=0
	timed_out=false
	limit="${MB_SMART_TEST_TIMEOUT:-900}"
	[[ "$limit" =~ ^[0-9]+$ && "$limit" -gt 0 ]] || limit=900
	# A scalar outputFile overrides the app config's shared report path.
	set -m
	nice -n 19 npx vitest related "${unit_files[@]}" --run --root apps/web --maxWorkers=2 --no-file-parallelism \
		--passWithNoTests=false --retry=0 --reporter=dot --reporter=json \
		"--outputFile=$unit_report" >"$unit_log" 2>&1 &
	run_pid=$!
	set +m
	elapsed=0
	while kill -0 "$run_pid" 2>/dev/null; do
		if [[ "$elapsed" -ge "$limit" ]]; then
			timed_out=true
			kill_group
			break
		fi
		sleep 1
		elapsed=$((elapsed + 1))
	done
	wait "$run_pid" 2>/dev/null || status=$?
	run_pid=""
	cat "$unit_log"
	if $timed_out; then
		echo "Related unit selection exceeded $limit s locally and was stopped."
		require_cloud_coverage
	elif [[ "$status" -ne 0 ]]; then
		if [[ "$status" -eq 1 && -s "$unit_report" ]] &&
			grep -q 'No test files found' "$unit_log" &&
			! grep -qiE 'Unhandled|Startup Error|Failed Suites|Failed Tests|error:' "$unit_log" &&
			node -e '
const report = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"));
const empty = report && typeof report === "object" && report.success === false
  && report.numTotalTestSuites === 0 && report.numTotalTests === 0
  && report.numFailedTestSuites === 0 && report.numFailedTests === 0
  && Array.isArray(report.testResults) && report.testResults.length === 0;
process.exit(empty ? 0 : 1);
' "$unit_report"; then
			require_cloud_coverage
		else
			exit "$status"
		fi
	fi
fi

if $browser_changes; then
	echo "Collecting browser tests without launching a browser or server..."
	# Shared fixtures/configuration can affect any configured project.
	if $collect_all; then
		E2E_TESTS=1 npx playwright test --config "$PROJECT_DIR/apps/web/playwright.config.iteration.ts" \
			--list --reporter=list
	else
		E2E_TESTS=1 npx playwright test --config "$PROJECT_DIR/apps/web/playwright.config.iteration.ts" \
			--list --reporter=list "${browser_specs[@]}"
	fi
fi

if ! $full_unit && [[ "$unit_count" -eq 0 ]] && ! $browser_changes; then
	echo "No relevant staged source or browser files - skipping tests."
fi
