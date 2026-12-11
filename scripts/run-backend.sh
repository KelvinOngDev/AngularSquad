#!/bin/sh
set -e

for port in 7001 5242; do
  for pid in $(lsof -t -nP -iTCP:${port} -sTCP:LISTEN 2>/dev/null); do
    kill "$pid" 2>/dev/null || true
  done
done

cd "$(dirname "$0")/../AngularSquadBackend"
exec dotnet run --launch-profile https
