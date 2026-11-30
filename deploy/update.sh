#!/usr/bin/env bash
# Обновить сайт после изменений на GitHub:  sudo bash /opt/portfolio/deploy/update.sh
set -euo pipefail
cd /opt/portfolio
git pull --ff-only
/opt/portfolio-venv/bin/pip install -q -r server/requirements.txt
systemctl restart portfolio
echo "Обновлено."
