#!/usr/bin/env bash
# Runs the built image the way Home Assistant does: settings in
# /data/options.json, owned by root and readable by nobody else.
#   packages/proxy/test-container.sh <image>
set -euo pipefail
image="$1"
work="$(mktemp -d)"
cleanup() {
  docker rm -f rmid-test rmid-bad >/dev/null 2>&1 || true
  [ -n "${upstream:-}" ] && kill "$upstream" 2>/dev/null || true
  sudo rm -rf "$work"
}
trap cleanup EXIT
fail() { echo "FAIL: $1"; docker logs rmid-test 2>&1 || true; exit 1; }

# A stand-in provider that records what reaches it and echoes the message.
node -e '
  const fs = require("fs");
  require("http").createServer((q, s) => {
    let b = ""; q.on("data", (c) => (b += c)).on("end", () => {
      fs.writeFileSync(process.argv[1], b);
      s.setHeader("content-type", "application/json");
      s.end(JSON.stringify({ choices: [{ message: { content: JSON.parse(b).messages[0].content } }] }));
    });
  }).listen(18080, "0.0.0.0");' "$work/seen.json" &
upstream=$!

mkdir "$work/data" "$work/bad"
echo '{"upstream":"custom","custom_upstream_url":"http://host.docker.internal:18080","always_redact":["Noa","נועה"],"never_redact":[],"skip_categories":[],"log_stats":true,"block_attachments":true}' > "$work/data/options.json"
echo '{ broken' > "$work/bad/options.json"
sudo chown -R root:root "$work/data" "$work/bad"
sudo chmod 600 "$work/data/options.json" "$work/bad/options.json"

docker run -d --name rmid-test --add-host host.docker.internal:host-gateway -p 18787:8787 -v "$work/data:/data" "$image" >/dev/null
for _ in $(seq 1 30); do curl -sf http://127.0.0.1:18787/healthz >/dev/null && break; sleep 0.5; done

docker logs rmid-test 2>&1 | grep -q "always redact: 2 term(s)" || fail "settings were not loaded"
docker exec rmid-test grep -qE '^Uid:[[:space:]]+1000[[:space:]]+1000[[:space:]]+1000' /proc/1/status || fail "still running as root"

msg='Is Noa home? תגיד לנועה light.noa_lamp'
reply="$(curl -s -H 'content-type: application/json' -d "{\"messages\":[{\"role\":\"user\",\"content\":\"$msg\"}]}" http://127.0.0.1:18787/v1/chat/completions)"
grep -qi "term_1" "$work/seen.json" || fail "nothing was hidden"
if grep -qiE 'noa|נועה' "$work/seen.json"; then fail "a listed name reached the provider"; fi
grep -qF "$msg" <<<"$reply" || fail "the answer was not restored: $reply"

code="$(curl -s -o /dev/null -w '%{http_code}' -H 'content-type: application/json' -d '{"messages":[{"role":"user","content":[{"type":"image_url","image_url":{"url":"x"}}]}]}' http://127.0.0.1:18787/v1/chat/completions)"
[ "$code" = 403 ] || fail "block_attachments was ignored ($code)"

if timeout 20 docker run --name rmid-bad -v "$work/bad:/data" "$image" > "$work/bad.log" 2>&1; then fail "started with broken settings"; fi
grep -q "settings" "$work/bad.log" || fail "no clear error for broken settings: $(cat "$work/bad.log")"
echo "Container test passed"
