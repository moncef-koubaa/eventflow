#!/usr/bin/env bash
set -eu
case "${1:-}" in
  sales|finance) ;;
  *) echo 'Usage: bash integration/run.sh sales|finance' >&2; exit 1 ;;
esac
cd "$(dirname "$0")/../.mule/$1"
export MULE_HOME="$PWD" MULE_BASE="$PWD"
exec ./bin/mule console -M-XX:ActiveProcessorCount=2
