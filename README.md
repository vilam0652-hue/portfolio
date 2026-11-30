# Портфолио

Сайт собирается командой `python build.py` из `style.css` и списков в `build.py`.

## Сайт с заказами (VPS)

Папка `server/` — тот же сайт, но с заказами, личным кабинетом клиента и админкой.
GitHub Pages продолжает показывать статичный `index.html`, а на VPS работает `server/`.

**Установка на VPS** (Ubuntu 22.04/24.04 или Debian 12, под root или через sudo):

```bash
git clone https://github.com/vilam0652-hue/portfolio /opt/portfolio
sudo bash /opt/portfolio/deploy/install.sh мой-домен.ru   # или без домена: только по IP и http
sudo bash /opt/portfolio/deploy/admin.sh                  # создать свой вход в админку
```

Если есть домен, сначала направь его A-запись на IP сервера — HTTPS-сертификат Caddy получит сам.

- Обновить сайт после изменений на GitHub: `sudo bash /opt/portfolio/deploy/update.sh`
- Сменить пароль админа: снова `sudo bash /opt/portfolio/deploy/admin.sh`
- Уведомления о заказах в Telegram: впиши `TG_BOT_TOKEN` и `TG_CHAT_ID` в `/etc/portfolio.env`, затем `sudo systemctl restart portfolio`
- Логи: `journalctl -u portfolio -f`
- База: `/var/lib/portfolio/site.db`, копии каждый день в `/var/lib/portfolio/backups`

**Что умеет**

- Клиент регистрируется, оформляет заказ, видит статус, цену, срок и переписывается с тобой в заказе.
- Админка `/admin`: все заказы со статусами и поиском, смена статуса, цены и срока, переписка,
  заметки для себя, удаление; редактор услуг и цен (сразу меняет главную); переключатель
  «Принимаю заказы»; список клиентов с блокировкой и сбросом пароля.

**Проверить на своём компьютере**

```bash
pip install -r server/requirements.txt
flask --app server.app create-admin
flask --app server.app run        # http://127.0.0.1:5000
```
