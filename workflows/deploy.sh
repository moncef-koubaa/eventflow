#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
curl --fail-with-body -sS "${CAMUNDA_REST:-http://127.0.0.1:8080/v2}/deployments" \
  -F 'resources=@approval.form' \
  -F 'resources=@ticket-purchase.bpmn' \
  -F 'resources=@ticket-refund.bpmn'
echo
