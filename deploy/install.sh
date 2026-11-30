#!/usr/bin/env bash
# Установка сайта на VPS (Ubuntu 22.04/24.04 или Debian 12).
#   git clone https://github.com/vilam0652-hue/portfolio /opt/portfolio
#   sudo bash /opt/portfolio/deploy/install.sh example.com     # с доменом и HTTPS
#   sudo bash /opt/portfolio/deploy/install.sh                 # без домена, по IP (только http)
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Запусти через sudo"; exit 1; }
DOMAIN="${1:-}"
APP=/opt/portfolio
VENV=/opt/portfolio-venv
DATA=/var/lib/portfolio
ENVF=/etc/portfolio.env
cd "$APP"

echo "== Пакеты"
apt-get update -q
apt-get install -y -q python3-venv python3-pip git curl debian-keyring debian-archive-keyring apt-transport-https gnupg sqlite3
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q && apt-get install -y -q caddy
fi

echo "== Пользователь и папки"
id portfolio >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin portfolio
mkdir -p "$DATA/backups" && chown -R portfolio:portfolio "$DATA" && chmod 750 "$DATA"

echo "== Python"
[ -d "$VENV" ] || python3 -m venv "$VENV"
"$VENV/bin/pip" install -q --upgrade pip
"$VENV/bin/pip" install -q -r "$APP/server/requirements.txt"

echo "== Настройки"
if [ ! -f "$ENVF" ]; then
  cat > "$ENVF" <<CONF
SECRET_KEY=$(python3 -c 'import secrets;print(secrets.token_hex(32))')
DATABASE=$DATA/site.db
COOKIE_SECURE=$([ -n "$DOMAIN" ] && echo 1 || echo 0)
# Уведомления о заказах в Telegram (необязательно): токен от @BotFather и твой chat id
TG_BOT_TOKEN=
TG_CHAT_ID=
CONF
  chmod 640 "$ENVF" && chown root:portfolio "$ENVF"
fi

echo "== Служба"
cat > /etc/systemd/system/portfolio.service <<UNIT
[Unit]
Description=Portfolio site
After=network.target

[Service]
User=portfolio
Group=portfolio
WorkingDirectory=$APP
EnvironmentFile=$ENVF
ExecStart=$VENV/bin/gunicorn --workers 2 --bind 127.0.0.1:8000 --access-logfile - server.app:app
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$DATA
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now portfolio
systemctl restart portfolio

echo "== Caddy"
SITE="${DOMAIN:-:80}"
cat > /etc/caddy/Caddyfile <<CADDY
$SITE {
	encode gzip
	reverse_proxy 127.0.0.1:8000
}
CADDY
systemctl reload caddy || systemctl restart caddy

if command -v ufw >/dev/null && ufw status | grep -q active; then ufw allow 80/tcp; ufw allow 443/tcp; fi

echo "== Ежедневная копия базы (хранится 14 дней)"
cat > /etc/cron.daily/portfolio-backup <<'CRON'
#!/bin/sh
sqlite3 /var/lib/portfolio/site.db ".backup /var/lib/portfolio/backups/site-$(date +%F).db"
find /var/lib/portfolio/backups -name 'site-*.db' -mtime +14 -delete
chown -R portfolio:portfolio /var/lib/portfolio/backups
CRON
chmod 755 /etc/cron.daily/portfolio-backup

echo
echo "Готово. Сайт: ${DOMAIN:+https://$DOMAIN}${DOMAIN:-http://$(curl -s4 ifconfig.me || echo IP-сервера)}"
echo "Теперь создай свой вход в админку:  sudo bash $APP/deploy/admin.sh"
