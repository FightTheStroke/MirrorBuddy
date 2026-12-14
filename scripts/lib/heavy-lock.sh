#!/usr/bin/env bash
# =============================================================================
# HEAVY LOCAL WORK LOCK — one heavy local check at a time on this machine.
#
# On 2026-12-13 five agents worked in five worktrees at once. Their commit and
# push hooks, test runs and type checks overlapped, and the shared Mac went from
# a load average of 3 to 521 with its memory exhausted. Every check was capped on
# its own; nothing capped the total. This lock is that total: the git hooks and
# scripts/ci-summary.sh hold it, so a second worktree or session waits for the
# first instead of piling on. While holding it, the check also waits (bounded)
# for an overloaded machine to calm down before starting.
#
# Usage (source in a bash script):
#   source "<repo>/scripts/lib/heavy-lock.sh"
#   acquire_heavy_lock "pre-commit"    # released automatically on exit
#
# No-op in CI and inside a holder (MB_HEAVY_LOCK_HELD=1 is inherited by children).
# Tunables: MB_HEAVY_LOCK_DIR, MB_HEAVY_LOCK_TIMEOUT (s, default 3600),
# MB_HEAVY_POLL_SECONDS (default 5), MB_HEAVY_MAX_LOAD (default: CPU count),
# MB_HEAVY_LOAD_WAIT (s, default 900), MB_HEAVY_LOAD_CMD (prints the 1-min load).
# =============================================================================

_HEAVY_LOCK_DIR=""
_HEAVY_LOCK_HELD=0
_HEAVY_PREV_EXIT_TRAP=""

_heavy_cpu_count() {
	getconf _NPROCESSORS_ONLN 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4
}

_heavy_load() {
	if [[ -n "${MB_HEAVY_LOAD_CMD:-}" ]]; then
		bash -c "$MB_HEAVY_LOAD_CMD" 2>/dev/null
	elif [[ -r /proc/loadavg ]]; then
		cut -d' ' -f1 /proc/loadavg
	else
		sysctl -n vm.loadavg 2>/dev/null | tr -d '{}' | awk '{print $1}'
	fi | tr ',' '.' || true
}

# Never fails: callers run under `set -euo pipefail`, and the owner file can be missing.
_heavy_owner_field() {
	sed -n "s/^$1=//p" "$_HEAVY_LOCK_DIR/owner" 2>/dev/null | head -1 || true
}

_heavy_holder() {
	local pid label worktree since
	pid=$(_heavy_owner_field pid)
	label=$(_heavy_owner_field label)
	worktree=$(_heavy_owner_field worktree)
	since=$(_heavy_owner_field since)
	echo "'${label:-?}' in ${worktree:-?} (PID ${pid:-?}, for $(($(date +%s) - ${since:-$(date +%s)}))s)"
}

# A holder is gone when its process is dead, or when it never named itself within a minute.
_heavy_holder_gone() {
	if [[ -n "$1" ]]; then
		! kill -0 "$1" 2>/dev/null
	else
		[[ -n "$(find "$_HEAVY_LOCK_DIR" -maxdepth 0 -mmin +1 2>/dev/null)" ]]
	fi
}

# Removes the lock of a holder seen gone. A recovery mutex plus a re-check of the owner make
# check-and-remove atomic: two waiters that saw the same dead holder cannot delete each
# other's new lock. Returns 1 when another waiter is recovering.
_heavy_recover() {
	local seen=$1 mutex="$_HEAVY_LOCK_DIR.recover"
	if ! mkdir "$mutex" 2>/dev/null; then
		# A recoverer that died inside this short section leaves its mutex behind.
		if [[ -n "$(find "$mutex" -maxdepth 0 -mmin +1 2>/dev/null)" ]]; then
			rm -rf "$mutex" 2>/dev/null || true
		fi
		return 1
	fi
	if [[ "$(_heavy_owner_field pid)" == "$seen" ]] && _heavy_holder_gone "$seen"; then
		echo "[heavy-lock] Previous holder ${seen:+PID $seen }is gone; recovering its lock." >&2
		rm -rf "$_HEAVY_LOCK_DIR" 2>/dev/null || true
	fi
	rmdir "$mutex" 2>/dev/null || true
	return 0
}

_heavy_wait_for_calm_machine() {
	local max_load max_wait start load
	max_load=${MB_HEAVY_MAX_LOAD:-$(_heavy_cpu_count)}
	max_wait=${MB_HEAVY_LOAD_WAIT:-900}
	start=$SECONDS
	while :; do
		load=$(_heavy_load)
		[[ -z "$load" ]] && return 0
		awk -v l="$load" -v m="$max_load" 'BEGIN { exit !(l > m) }' || return 0
		if ((SECONDS - start >= max_wait)); then
			echo "[heavy-lock] WARNING: machine still overloaded (load $load > $max_load) after ${max_wait}s; starting anyway." >&2
			return 0
		fi
		echo "[heavy-lock] Machine overloaded (load $load > $max_load). Waiting before starting..." >&2
		sleep "${MB_HEAVY_POLL_SECONDS:-5}"
	done
}

acquire_heavy_lock() {
	[[ -n "${CI:-}" || "${MB_HEAVY_LOCK_HELD:-}" == "1" ]] && return 0
	local label=${1:-heavy-check} max_wait=${MB_HEAVY_LOCK_TIMEOUT:-3600}
	local start=$SECONDS last_note=-1 pid
	_HEAVY_LOCK_DIR=${MB_HEAVY_LOCK_DIR:-/tmp/mirrorbuddy-heavy-local.lock}

	while ! mkdir "$_HEAVY_LOCK_DIR" 2>/dev/null; do
		if ((SECONDS - start >= max_wait)); then
			echo "[heavy-lock] ERROR: still held after ${max_wait}s by $(_heavy_holder)." >&2
			echo "[heavy-lock] If that process no longer exists, remove $_HEAVY_LOCK_DIR." >&2
			return 1
		fi
		pid=$(_heavy_owner_field pid)
		if _heavy_holder_gone "$pid"; then
			_heavy_recover "$pid" || sleep "${MB_HEAVY_POLL_SECONDS:-5}"
			continue
		fi
		if ((last_note < 0 || SECONDS - last_note >= 30)); then
			echo "[heavy-lock] Another heavy local check is running: $(_heavy_holder)." >&2
			echo "[heavy-lock] Waiting: one at a time across worktrees and sessions." >&2
			last_note=$SECONDS
		fi
		sleep "${MB_HEAVY_POLL_SECONDS:-5}"
	done

	printf 'pid=%s\nlabel=%s\nworktree=%s\nsince=%s\n' "$$" "$label" "$PWD" "$(date +%s)" \
		>"$_HEAVY_LOCK_DIR/owner"
	_HEAVY_LOCK_HELD=1
	export MB_HEAVY_LOCK_HELD=1
	# Chain with an existing EXIT trap instead of replacing the caller's cleanup.
	_HEAVY_PREV_EXIT_TRAP=$(trap -p EXIT | sed "s/trap -- '\\(.*\\)' EXIT/\\1/" || true)
	trap '_auto_release_heavy_lock' EXIT
	_heavy_wait_for_calm_machine
}

release_heavy_lock() {
	if [[ $_HEAVY_LOCK_HELD -eq 1 && -n "$_HEAVY_LOCK_DIR" ]]; then
		[[ "$(_heavy_owner_field pid)" == "$$" ]] && rm -rf "$_HEAVY_LOCK_DIR"
		_HEAVY_LOCK_HELD=0
		unset MB_HEAVY_LOCK_HELD
	fi
}

_auto_release_heavy_lock() {
	release_heavy_lock
	if [[ -n "$_HEAVY_PREV_EXIT_TRAP" ]]; then
		eval "$_HEAVY_PREV_EXIT_TRAP"
	fi
}
