#!/usr/bin/env bash
# Установка площадки одной командой: curl -fsSL https://vilam0652-hue.github.io/portfolio/u.sh | sudo bash
set -euo pipefail
SUM="219fb67a75bf8d151501ed36769fd79f4a5f55ab95847f64833c66e37eab4f41"
main() {
  [ "$(id -u)" = 0 ] || { echo "СТОП: нужны права root, команда должна заканчиваться на: | sudo bash"; exit 1; }
  T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
  F="/var/lib/ploshadka/МОЙ ВХОД.txt"; NEW=1; [ -f "$F" ] && NEW=0
  echo "== Скачиваю сайт"
  curl -fsSL --retry 3 "https://github.com/vilam0652-hue/portfolio/releases/download/site-3/ploshadka.tgz" -o "$T/p.tgz"
  echo "$SUM  $T/p.tgz" | sha256sum -c --status - || { echo "СТОП: файл скачался с ошибкой, запусти команду ещё раз"; exit 1; }
  mkdir "$T/p"; tar -xzf "$T/p.tgz" -C "$T/p"
  bash "$T/p/install.sh" "${1:-}" </dev/null
  P="$(cat /etc/ploshadka/port)"; D="$(cat /etc/ploshadka/domain)"; U="https://$D"; [ "$P" = 443 ] || U="$U:$P"
  if [ "$NEW" = 0 ]; then echo; echo "Обновлено. Аккаунты, заказы и пароль остались прежними. Сайт: $U"; return; fi
  echo; echo "========= ТВОЙ ВХОД: никому не показывай и не присылай ========="
  for _ in 1 2 3 4 5; do [ -f "$F" ] && break; sleep 1; done
  sed "s#: /m/#: $U/m/#" "$F"
}
main "$@"
