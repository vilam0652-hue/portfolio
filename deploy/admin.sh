#!/usr/bin/env bash
# Создать администратора или сменить ему пароль:  sudo bash /opt/portfolio/deploy/admin.sh
set -euo pipefail
cd /opt/portfolio
set -a; . /etc/portfolio.env; set +a
exec sudo -E -u portfolio /opt/portfolio-venv/bin/flask --app server.app create-admin
