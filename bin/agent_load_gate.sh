#!/bin/sh
# PreToolUse hook on Agent (.claude/settings.json): refuse a spawn while the 5-minute load is 8 or more, or the
# 1-minute load 12 or more, so a finished test run's short spike alone does not block (loka-zzgsf; owner rules,
# agent caps). An unparseable load (a comma-decimal locale) lets the spawn through. Exit 2 blocks the tool call
# and shows stderr to the agent.
loads=$(uptime | sed 's/.*load averages*: *//; s/, / /g')
if echo "$loads" | awk '{ n = "^[0-9]+([.][0-9]+)?$"; exit !($1 ~ n && $2 ~ n && ($2 + 0 >= 8 || $1 + 0 >= 12)) }'; then
  echo "Agent spawn refused: load is $(echo "$loads" | cut -d' ' -f1,2) (1 and 5 minutes; limits 12 and 8). Wait for running tests to finish, then retry." >&2
  exit 2
fi
