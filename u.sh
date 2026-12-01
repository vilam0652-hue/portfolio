#!/usr/bin/env bash
# Установка площадки одной командой: curl -fsSL https://vilam0652-hue.github.io/portfolio/u.sh | sudo bash
set -euo pipefail
SUM="62a9dbf9ea5af835fcad23d26eaa3d14c674faa79e34f1a94e9abadbdc5ef37b"
main() {
  [ "$(id -u)" = 0 ] || { echo "СТОП: нужны права root, команда должна заканчиваться на: | sudo bash"; exit 1; }
  T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
  echo "== Скачиваю сайт"
  curl -fsSL --retry 3 "https://github.com/vilam0652-hue/portfolio/releases/download/site-1/ploshadka.tgz" -o "$T/p.tgz"
  echo "$SUM  $T/p.tgz" | sha256sum -c --status - || { echo "СТОП: файл скачался с ошибкой, запусти команду ещё раз"; exit 1; }
  mkdir "$T/p"; tar -xzf "$T/p.tgz" -C "$T/p"
  bash "$T/p/install.sh" "${1:-}" </dev/null
  echo; echo "========= ТВОЙ ВХОД: никому не показывай и не присылай ========="
  for _ in 1 2 3 4 5; do [ -f "/var/lib/ploshadka/МОЙ ВХОД.txt" ] && break; sleep 1; done
  cat "/var/lib/ploshadka/МОЙ ВХОД.txt"
  P="$(cat /etc/caddy/ploshadka.ok)"; D="$(cat /etc/caddy/ploshadka.domain)"; [ "$P" = 443 ] && P="" || P=":$P"
  echo "Личную ссылку /m/... допиши после https://$D$P"
}
main "$@"
