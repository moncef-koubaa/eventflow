#!/usr/bin/env bash
# Local Ubuntu x86-64 demonstration. Keep the process in the foreground.
set -Eeuo pipefail
cd "$(dirname "$0")"
state="$PWD/.eventflow"
mkdir -p "$state/cache" "$state/logs"
[[ $(uname -sm) == 'Linux x86_64' ]] || { echo 'This launcher requires Linux x86-64.'; exit 1; }
for tool in python3 curl tar xz unzip sha256sum flock setsid; do
  command -v "$tool" >/dev/null || { echo "Missing $tool. Install Ubuntu packages curl python3 unzip xz-utils util-linux."; exit 1; }
done
exec 9>"$state/lock"
flock -n 9 || { echo 'Another EventFlow demo is already running.'; exit 1; }
export NO_PROXY=localhost,127.0.0.1 no_proxy=localhost,127.0.0.1
export CAMUNDA_REST=http://127.0.0.1:8080/v2
unset SERVICE MULE_HOME MULE_BASE
export HOST=127.0.0.1 BASE_PORT=3101 DATA_DIR="$state/data"
python3 - <<'PY'
import socket
for p in [3101,3102,3103,3104,3105,8081,8082,8080,8086,26500,26501,26502,9600]:
    with socket.socket() as s:
        if s.connect_ex(('127.0.0.1',p))==0:
            raise SystemExit(f"Port {p} is occupied. Stop the previous service before starting EventFlow.")
PY

install_archive() {
  local name=$1 archive="$state/cache/$1.$2" url=$3 hash=$4
  [[ ! -f "$state/$name/.ready" ]] || return 0
  if [[ ! -f "$archive" ]]; then
    echo "Downloading $name..."
    curl --retry 3 -fL "$url" -o "$archive.part"
    mv "$archive.part" "$archive"
  fi
  echo "$hash  $archive" | sha256sum -c - || { echo "Remove $archive and retry."; exit 1; }
  mkdir -p "$state/$name"
  tar xf "$archive" -C "$state/$name" --strip-components=1
  touch "$state/$name/.ready"
}

echo '[1/5] Preparing local runtimes'
install_archive node24 tar.xz https://nodejs.org/dist/v24.14.0/node-v24.14.0-linux-x64.tar.xz 41cd79bb7877c81605a9e68ec4c91547774f46a40c67a17e34d7179ef11729df
install_archive jdk17 tar.gz https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_x64_linux_hotspot_17.0.21.1_2.tar.gz 0b0ac5eab6db6abaec68c9913bcddb31321e5da411c45073d520d9c125e6f7b4
install_archive jdk21 tar.gz https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jdk_x64_linux_hotspot_21.0.13.1_2.tar.gz bb8a93f9ae6e7a693b2b721e85dbeff26ae1a77447985a8d7afcdd9c7cf6222e
install_archive camunda-8.9.33 tar.gz https://github.com/camunda/camunda/releases/download/8.9.33/camunda8-run-8.9.33-linux-x86_64.tar.gz 5d5f32d7f4be71d3f0c3edc098e80b50a317dcfc9997556beb99b2e28d734635
export PATH="$state/node24/bin:$PATH"
npm ci --prefer-offline --no-audit --no-fund
python3 integration/setup.py
pids=()
camunda_started=0
camunda() (
  cd "$state/camunda-8.9.33"
  export JAVA_HOME="$state/jdk21" SERVER_ADDRESS=127.0.0.1
  export PATH="$JAVA_HOME/bin:$PATH" JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=3 -Xmx1300m"
  ./c8run "$1" 9>&-
)
cleanup() {
  local rc=$?
  trap - EXIT INT TERM
  set +e
  if (( rc != 0 )); then
    echo "Startup failed. Logs: $state/logs"
    tail -n 6 "$state"/logs/*.log
  fi
  echo 'Stopping EventFlow...'
  if ((camunda_started)); then camunda stop >>"$state/logs/camunda.log" 2>&1; fi
  for pid in "${pids[@]}"; do kill -TERM -- "-$pid" 2>/dev/null; done
  wait
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 0' INT TERM
launch() {
  local name=$1
  shift
  setsid "$@" 9>&- >"$state/logs/$name.log" 2>&1 &
  pids+=("$!")
}
echo '[2/5] Starting five services and two Mule runtimes'
launch services node services/start.ts
for bus in sales finance; do
  launch "$bus" env JAVA_HOME="$state/jdk17" PATH="$state/jdk17/bin:$PATH" bash integration/run.sh "$bus"
done
echo '[3/5] Starting Camunda and REST connectors'
camunda_started=1
camunda start >"$state/logs/camunda.log" 2>&1
echo '[4/5] Checking services and deploying workflows'
ready() {
  local port
  for port in 3101 3102 3103 3104 3105; do
    curl -fs --max-time 3 "http://127.0.0.1:$port/health" >/dev/null || return 1
  done
  curl -fs --max-time 10 http://127.0.0.1:8081/customers/C-1 >/dev/null || return 1
  [[ $(curl -s --max-time 10 -o /dev/null -w '%{http_code}' http://127.0.0.1:8082/payments/by-reservation/readiness) == 404 ]] || return 1
  curl -fs --max-time 5 "$CAMUNDA_REST/topology" >/dev/null
}
until_at=$((SECONDS+150))
until ready; do
  ((SECONDS < until_at)) || { echo 'Timed out checking services.'; exit 1; }
  sleep 2
done
bash workflows/deploy.sh >"$state/logs/deploy.log"
echo '[5/5] Buying a €600 ticket and waiting for its approval task'
node workflows/demo.mjs | tee "$state/logs/demo.log"
echo 'Ready! Open http://localhost:8080/tasklist  (demo / demo)'
echo 'Keep this terminal open. Ctrl+C stops the demo.'
wait -n
echo 'A service stopped unexpectedly.'
exit 1
