"""Сайт-портфолио с заказами, личным кабинетом и админкой.

Запуск для проверки на своём компьютере:
    pip install -r server/requirements.txt
    flask --app server.app init-db
    flask --app server.app create-admin
    flask --app server.app run
"""
import json
import os
import secrets
import sqlite3
import threading
import time
import urllib.parse
import urllib.request
from functools import wraps
from pathlib import Path

import click
from flask import (Flask, abort, flash, g, redirect, render_template, request,
                   send_from_directory, session, url_for)
from werkzeug.security import check_password_hash, generate_password_hash

ROOT = Path(__file__).resolve().parent.parent  # корень репозитория (img, vid, font, demo)

app = Flask(__name__, template_folder="templates")
app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY") or "dev-only-change-me",
    DATABASE=os.environ.get("DATABASE", str(ROOT / "_tmp" / "site.db")),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.environ.get("COOKIE_SECURE", "0") == "1",
    PERMANENT_SESSION_LIFETIME=60 * 60 * 24 * 30,
    MAX_CONTENT_LENGTH=64 * 1024,
)
TG_TOKEN = os.environ.get("TG_BOT_TOKEN", "")
TG_CHAT = os.environ.get("TG_CHAT_ID", "")

STATUSES = {
    "new": "Новый",
    "talk": "Обсуждаем",
    "work": "В работе",
    "draft": "Черновик готов",
    "pay": "Ждёт оплаты",
    "done": "Готово",
    "cancel": "Отменён",
}

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '', password TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS categories(
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS items(
  id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL, price TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
  category TEXT NOT NULL, item TEXT NOT NULL DEFAULT '', idea TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
  price TEXT NOT NULL DEFAULT '', deadline TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS messages(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id), body TEXT NOT NULL,
  created INTEGER NOT NULL, seen_by_admin INTEGER NOT NULL DEFAULT 0,
  seen_by_client INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""

# Цены с текущего сайта — попадают в базу при первом запуске, дальше меняются в админке.
SEED = [
    ("Ролики с историей", "Сюжет, озвучка и субтитры входят в цену.",
     [("до 20 секунд", "150 ₽"), ("20–30 секунд", "200 ₽"), ("31–60 секунд", "300 ₽")]),
    ("3D-анимация", "Блочные герои, сцена, свет и звук. Срок 2–6 дней.",
     [("10–20 секунд", "от 400 ₽"), ("до минуты", "от 900 ₽")]),
    ("Монтаж", "Твоё видео или голос, я собираю.",
     [("монтаж до минуты", "от 150 ₽"), ("озвучка ИИ-голосом", "от 150 ₽"), ("субтитры", "от 100 ₽")]),
    ("Сайты", "Работают на телефоне и компьютере. Срок 2–5 дней.",
     [("одна страница", "от 700 ₽"), ("портфолио, 3–5 разделов", "от 1 200 ₽")]),
    ("Игры и приложения", "Одна понятная механика или твой сайт в виде APK.",
     [("браузерная игра", "от 1 000 ₽"), ("APK из готового сайта", "от 500 ₽"), ("Telegram-бот", "от 300 ₽")]),
    ("3D и дизайн", "Модель, комната или оформление. Срок 1–5 дней.",
     [("3D-модель по фото", "от 500 ₽"), ("3D-комната", "от 1 000 ₽"),
      ("презентация до 10 слайдов", "от 300 ₽"), ("мини-брендбук", "от 1 000 ₽")]),
]
DEFAULT_SETTINGS = {
    "price_intro": "Цены мы ставим сами. «От» значит, что точную сумму назову после обсуждения идеи, до начала работы.",
    "fix_note": "Первая мелкая бесплатно, каждая следующая 50 ₽.",
    "accepting": "1",
}


# ---------- база ----------
def db():
    if "db" not in g:
        g.db = sqlite3.connect(app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys=ON")
    return g.db


@app.teardown_appcontext
def close_db(_exc):
    conn = g.pop("db", None)
    if conn is not None:
        conn.close()


def init_db():
    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)
    conn = db()
    conn.executescript(SCHEMA)
    conn.execute("PRAGMA journal_mode=WAL")
    if not conn.execute("SELECT 1 FROM categories LIMIT 1").fetchone():
        for ci, (title, note, items) in enumerate(SEED):
            cid = conn.execute("INSERT INTO categories(title,note,sort) VALUES(?,?,?)",
                               (title, note, ci)).lastrowid
            for ii, (name, price) in enumerate(items):
                conn.execute("INSERT INTO items(category_id,name,price,sort) VALUES(?,?,?,?)",
                             (cid, name, price, ii))
    for k, v in DEFAULT_SETTINGS.items():
        conn.execute("INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)", (k, v))
    conn.commit()


def setting(key):
    row = db().execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return row["value"] if row else DEFAULT_SETTINGS.get(key, "")


def price_list(only_visible=True):
    cats = db().execute("SELECT * FROM categories" + (" WHERE visible=1" if only_visible else "")
                        + " ORDER BY sort,id").fetchall()
    items = db().execute("SELECT * FROM items ORDER BY sort,id").fetchall()
    out = []
    for c in cats:
        out.append({**dict(c), "items": [dict(i) for i in items if i["category_id"] == c["id"]]})
    return out


@app.cli.command("init-db")
def init_db_cmd():
    """Создать таблицы и залить стартовые цены."""
    init_db()
    click.echo("База готова: " + app.config["DATABASE"])


@app.cli.command("create-admin")
@click.option("--email", prompt="Email для входа")
@click.option("--name", prompt="Имя", default="Вильям")
@click.password_option(prompt="Пароль (минимум 8 символов)")
def create_admin(email, name, password):
    """Создать администратора или сделать существующего пользователя админом."""
    init_db()
    email = email.strip().lower()
    if len(password) < 8:
        raise click.ClickException("Пароль короче 8 символов")
    conn = db()
    row = conn.execute("SELECT id FROM users WHERE email=?", (email,)).fetchone()
    if row:
        conn.execute("UPDATE users SET is_admin=1, password=? WHERE id=?",
                     (generate_password_hash(password), row["id"]))
    else:
        conn.execute("INSERT INTO users(email,name,password,is_admin,created) VALUES(?,?,?,1,?)",
                     (email, name, generate_password_hash(password), int(time.time())))
    conn.commit()
    click.echo("Администратор готов: " + email)


# ---------- пользователи, защита ----------
def current_user():
    if "user" not in g:
        g.user = None
        uid = session.get("uid")
        if uid:
            u = db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
            if u and not u["blocked"] and session.get("ver") == u["password"][-12:]:
                g.user = u
            else:
                session.clear()
    return g.user


def login_required(f):
    @wraps(f)
    def wrapper(*a, **kw):
        if not current_user():
            return redirect(url_for("login", next=request.full_path.rstrip("?")))
        return f(*a, **kw)
    return wrapper


def admin_required(f):
    @wraps(f)
    def wrapper(*a, **kw):
        u = current_user()
        if not u:
            return redirect(url_for("login", next=request.full_path.rstrip("?")))
        if not u["is_admin"]:
            abort(403)
        return f(*a, **kw)
    return wrapper


def csrf_token():
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]


@app.before_request
def check_csrf():
    if request.method == "POST":
        sent = request.form.get("csrf", "")
        if not sent or not secrets.compare_digest(sent, session.get("csrf", "")):
            abort(400, "Форма устарела. Обнови страницу и попробуй ещё раз.")


_attempts = {}


def too_many_attempts(key, limit=8, window=600):
    now = time.time()
    hits = [t for t in _attempts.get(key, []) if now - t < window]
    _attempts[key] = hits
    return len(hits) >= limit


def note_attempt(key):
    _attempts.setdefault(key, []).append(time.time())


def client_ip():
    # за Caddy реальный адрес приходит в X-Forwarded-For
    return (request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
            or request.remote_addr or "?")


def unread_counts():
    u = current_user()
    if not u:
        return 0
    if u["is_admin"]:
        new_orders = db().execute("SELECT COUNT(*) FROM orders WHERE status='new'").fetchone()[0]
        msgs = db().execute(
            "SELECT COUNT(*) FROM messages m JOIN users x ON x.id=m.user_id "
            "WHERE m.seen_by_admin=0 AND x.is_admin=0").fetchone()[0]
        return new_orders + msgs
    return db().execute(
        "SELECT COUNT(*) FROM messages m JOIN orders o ON o.id=m.order_id "
        "WHERE o.user_id=? AND m.user_id<>? AND m.seen_by_client=0", (u["id"], u["id"])).fetchone()[0]


@app.context_processor
def inject():
    return {"me": current_user(), "csrf_token": csrf_token, "STATUSES": STATUSES,
            "unread": unread_counts(), "fmt_time": fmt_time}


def fmt_time(ts):
    return time.strftime("%d.%m.%Y %H:%M", time.localtime(ts))


@app.after_request
def security_headers(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "same-origin")
    if request.path.startswith(("/admin", "/account", "/login", "/register", "/order")):
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Cache-Control"] = "no-store"
    return resp


def notify(text):
    """Сообщение в Telegram, если заданы TG_BOT_TOKEN и TG_CHAT_ID. Ошибки не мешают сайту."""
    if not (TG_TOKEN and TG_CHAT):
        return

    def send():
        try:
            data = urllib.parse.urlencode({"chat_id": TG_CHAT, "text": text}).encode()
            urllib.request.urlopen(f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage", data, timeout=10)
        except Exception as e:  # noqa: BLE001
            app.logger.warning("Telegram: %s", e)
    threading.Thread(target=send, daemon=True).start()


def clean(name, limit=200):
    return (request.form.get(name) or "").strip()[:limit]


# ---------- публичные страницы ----------
@app.route("/")
def index():
    return render_template("index.html", prices=price_list(), price_intro=setting("price_intro"),
                           fix_note=setting("fix_note"), accepting=setting("accepting") == "1")


@app.route("/<any(img,vid,font,demo):folder>/<path:name>")
def media(folder, name):
    return send_from_directory(ROOT / folder, name, max_age=60 * 60 * 24 * 7)


@app.route("/icon.svg")
def icon():
    return send_from_directory(Path(app.root_path) / "static", "icon.svg", max_age=86400)


@app.route("/register", methods=["GET", "POST"])
def register():
    if current_user():
        return redirect(url_for("account"))
    form = {}
    if request.method == "POST":
        form = {"name": clean("name", 60), "email": clean("email", 120).lower(), "contact": clean("contact", 120)}
        pw, pw2 = request.form.get("password", ""), request.form.get("password2", "")
        error = None
        if too_many_attempts("reg:" + client_ip(), limit=5, window=3600):
            error = "Слишком много регистраций с этого адреса. Попробуй позже."
        elif not form["name"]:
            error = "Напиши, как к тебе обращаться."
        elif "@" not in form["email"] or "." not in form["email"].split("@")[-1]:
            error = "Проверь email."
        elif len(pw) < 8:
            error = "Пароль должен быть не короче 8 символов."
        elif pw != pw2:
            error = "Пароли не совпадают."
        elif db().execute("SELECT 1 FROM users WHERE email=?", (form["email"],)).fetchone():
            error = "Такой email уже зарегистрирован. Попробуй войти."
        if error:
            flash(error, "err")
        else:
            note_attempt("reg:" + client_ip())
            h = generate_password_hash(pw)
            uid = db().execute("INSERT INTO users(email,name,contact,password,created) VALUES(?,?,?,?,?)",
                               (form["email"], form["name"], form["contact"], h, int(time.time()))).lastrowid
            db().commit()
            session.clear()
            session.permanent = True
            session.update(uid=uid, ver=h[-12:])
            nxt = request.args.get("next", "")
            return redirect(nxt if nxt.startswith("/") and not nxt.startswith("//") else url_for("order_new"))
    return render_template("register.html", form=form)


@app.route("/login", methods=["GET", "POST"])
def login():
    if current_user():
        return redirect(url_for("admin_orders") if current_user()["is_admin"] else url_for("account"))
    email = ""
    if request.method == "POST":
        email = clean("email", 120).lower()
        key = "login:" + client_ip()
        if too_many_attempts(key):
            flash("Слишком много попыток. Подожди 10 минут.", "err")
        else:
            u = db().execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
            if u and check_password_hash(u["password"], request.form.get("password", "")):
                if u["blocked"]:
                    flash("Аккаунт заблокирован.", "err")
                else:
                    session.clear()
                    session.permanent = True
                    session.update(uid=u["id"], ver=u["password"][-12:])
                    nxt = request.args.get("next", "")
                    if nxt.startswith("/") and not nxt.startswith("//"):
                        return redirect(nxt)
                    return redirect(url_for("admin_orders") if u["is_admin"] else url_for("account"))
            else:
                note_attempt(key)
                flash("Неверный email или пароль.", "err")
    return render_template("login.html", email=email)


@app.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return redirect(url_for("index"))


# ---------- кабинет клиента ----------
@app.route("/order", methods=["GET", "POST"])
@login_required
def order_new():
    u = current_user()
    prices = price_list()
    accepting = setting("accepting") == "1"
    form = {"category": request.args.get("c", ""), "contact": u["contact"]}
    if request.method == "POST":
        form = {"category": clean("category", 100), "item": clean("item", 150),
                "idea": clean("idea", 4000), "contact": clean("contact", 120)}
        valid_cats = {c["title"] for c in prices} | {"Другое"}
        if not accepting and not u["is_admin"]:
            flash("Сейчас заказы не принимаются. Загляни позже.", "err")
        elif form["category"] not in valid_cats:
            flash("Выбери, что нужно сделать.", "err")
        elif len(form["idea"]) < 10:
            flash("Опиши идею хотя бы парой предложений.", "err")
        elif too_many_attempts(f"order:{u['id']}", limit=10, window=3600):
            flash("Слишком много заказов за час. Подожди немного.", "err")
        else:
            note_attempt(f"order:{u['id']}")
            now = int(time.time())
            oid = db().execute(
                "INSERT INTO orders(user_id,category,item,idea,contact,created,updated) VALUES(?,?,?,?,?,?,?)",
                (u["id"], form["category"], form["item"], form["idea"], form["contact"], now, now)).lastrowid
            if form["contact"] and not u["contact"]:
                db().execute("UPDATE users SET contact=? WHERE id=?", (form["contact"], u["id"]))
            db().commit()
            notify(f"Новый заказ №{oid}\n{form['category']} {form['item']}\nОт: {u['name']} ({u['email']})\n"
                   f"Связь: {form['contact']}\n\n{form['idea'][:800]}")
            flash("Заказ отправлен. Я отвечу здесь, в заказе: назову цену и срок.", "ok")
            return redirect(url_for("order_view", oid=oid))
    return render_template("order_new.html", prices=prices, form=form, accepting=accepting)


@app.route("/account")
@login_required
def account():
    u = current_user()
    orders = db().execute(
        "SELECT o.*, (SELECT COUNT(*) FROM messages m WHERE m.order_id=o.id AND m.user_id<>? "
        "AND m.seen_by_client=0) AS unread FROM orders o WHERE user_id=? ORDER BY updated DESC",
        (u["id"], u["id"])).fetchall()
    return render_template("account.html", orders=orders)


@app.route("/account/settings", methods=["GET", "POST"])
@login_required
def account_settings():
    u = current_user()
    if request.method == "POST":
        action = request.form.get("action")
        if action == "profile":
            name, contact = clean("name", 60), clean("contact", 120)
            if not name:
                flash("Имя не может быть пустым.", "err")
            else:
                db().execute("UPDATE users SET name=?, contact=? WHERE id=?", (name, contact, u["id"]))
                db().commit()
                flash("Сохранено.", "ok")
        elif action == "password":
            if not check_password_hash(u["password"], request.form.get("old", "")):
                flash("Старый пароль неверный.", "err")
            elif len(request.form.get("new", "")) < 8:
                flash("Новый пароль должен быть не короче 8 символов.", "err")
            else:
                h = generate_password_hash(request.form["new"])
                db().execute("UPDATE users SET password=? WHERE id=?", (h, u["id"]))
                db().commit()
                session["ver"] = h[-12:]  # остальные устройства выйдут из аккаунта
                flash("Пароль изменён.", "ok")
        return redirect(url_for("account_settings"))
    return render_template("account_settings.html")


def load_order(oid):
    o = db().execute("SELECT o.*, u.name AS uname, u.email AS uemail, u.contact AS ucontact "
                     "FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?", (oid,)).fetchone()
    if not o:
        abort(404)
    return o


def order_messages(oid):
    return db().execute("SELECT m.*, u.name, u.is_admin FROM messages m JOIN users u ON u.id=m.user_id "
                        "WHERE order_id=? ORDER BY m.id", (oid,)).fetchall()


@app.route("/order/<int:oid>", methods=["GET", "POST"])
@login_required
def order_view(oid):
    u = current_user()
    o = load_order(oid)
    if o["user_id"] != u["id"]:
        if u["is_admin"]:
            return redirect(url_for("admin_order", oid=oid))
        abort(404)
    if request.method == "POST":
        if request.form.get("action") == "cancel" and o["status"] in ("new", "talk"):
            db().execute("UPDATE orders SET status='cancel', updated=? WHERE id=?", (int(time.time()), oid))
            db().commit()
            notify(f"Заказ №{oid} отменён клиентом {u['name']}")
            flash("Заказ отменён.", "ok")
        else:
            body = clean("body", 3000)
            if body and o["status"] != "cancel":
                now = int(time.time())
                db().execute("INSERT INTO messages(order_id,user_id,body,created,seen_by_client) VALUES(?,?,?,?,1)",
                             (oid, u["id"], body, now))
                db().execute("UPDATE orders SET updated=? WHERE id=?", (now, oid))
                db().commit()
                notify(f"Сообщение по заказу №{oid} от {u['name']}:\n{body[:800]}")
        return redirect(url_for("order_view", oid=oid) + "#chat")
    db().execute("UPDATE messages SET seen_by_client=1 WHERE order_id=? AND user_id<>?", (oid, u["id"]))
    db().commit()
    return render_template("order_view.html", o=o, msgs=order_messages(oid))


# ---------- админка ----------
@app.route("/admin")
@admin_required
def admin_orders():
    status = request.args.get("s", "active")
    q = request.args.get("q", "").strip()
    sql = ("SELECT o.*, u.name AS uname, u.email AS uemail, (SELECT COUNT(*) FROM messages m JOIN users x "
           "ON x.id=m.user_id WHERE m.order_id=o.id AND m.seen_by_admin=0 AND x.is_admin=0) AS unread "
           "FROM orders o JOIN users u ON u.id=o.user_id WHERE 1=1")
    args = []
    if status == "active":
        sql += " AND o.status NOT IN ('done','cancel')"
    elif status in STATUSES:
        sql += " AND o.status=?"
        args.append(status)
    if q:
        sql += " AND (o.idea LIKE ? OR u.name LIKE ? OR u.email LIKE ? OR o.id=?)"
        args += [f"%{q}%"] * 3 + [q if q.isdigit() else -1]
    orders = db().execute(sql + " ORDER BY o.updated DESC LIMIT 300", args).fetchall()
    counts = {r["status"]: r["n"] for r in db().execute("SELECT status, COUNT(*) n FROM orders GROUP BY status")}
    return render_template("admin/orders.html", orders=orders, status=status, q=q, counts=counts)


@app.route("/admin/order/<int:oid>", methods=["GET", "POST"])
@admin_required
def admin_order(oid):
    u = current_user()
    o = load_order(oid)
    if request.method == "POST":
        now = int(time.time())
        action = request.form.get("action")
        if action == "update":
            status = request.form.get("status", o["status"])
            if status not in STATUSES:
                abort(400)
            db().execute("UPDATE orders SET status=?, price=?, deadline=?, admin_note=?, updated=? WHERE id=?",
                         (status, clean("price", 60), clean("deadline", 60), clean("admin_note", 3000), now, oid))
            if status != o["status"]:
                db().execute("INSERT INTO messages(order_id,user_id,body,created,seen_by_admin) VALUES(?,?,?,?,1)",
                             (oid, u["id"], f"Статус заказа: {STATUSES[status]}", now))
            flash("Заказ обновлён.", "ok")
        elif action == "message":
            body = clean("body", 3000)
            if body:
                db().execute("INSERT INTO messages(order_id,user_id,body,created,seen_by_admin) VALUES(?,?,?,?,1)",
                             (oid, u["id"], body, now))
                db().execute("UPDATE orders SET updated=? WHERE id=?", (now, oid))
        elif action == "delete":
            db().execute("DELETE FROM orders WHERE id=?", (oid,))
            db().commit()
            flash(f"Заказ №{oid} удалён.", "ok")
            return redirect(url_for("admin_orders"))
        db().commit()
        return redirect(url_for("admin_order", oid=oid) + ("#chat" if action == "message" else ""))
    db().execute("UPDATE messages SET seen_by_admin=1 WHERE order_id=?", (oid,))
    db().commit()
    return render_template("admin/order.html", o=o, msgs=order_messages(oid))


@app.route("/admin/prices", methods=["GET", "POST"])
@admin_required
def admin_prices():
    if request.method == "POST":
        try:
            data = json.loads(request.form.get("data", "[]"))
            assert isinstance(data, list)
        except (ValueError, AssertionError):
            abort(400)
        conn = db()
        conn.execute("DELETE FROM items")
        conn.execute("DELETE FROM categories")
        for ci, c in enumerate(data[:30]):
            title = str(c.get("title", "")).strip()[:100]
            if not title:
                continue
            cid = conn.execute("INSERT INTO categories(title,note,sort,visible) VALUES(?,?,?,?)",
                               (title, str(c.get("note", "")).strip()[:300], ci,
                                1 if c.get("visible", True) else 0)).lastrowid
            for ii, it in enumerate((c.get("items") or [])[:30]):
                name, price = str(it.get("name", "")).strip()[:150], str(it.get("price", "")).strip()[:40]
                if name:
                    conn.execute("INSERT INTO items(category_id,name,price,sort) VALUES(?,?,?,?)",
                                 (cid, name, price, ii))
        for key in ("price_intro", "fix_note"):
            conn.execute("UPDATE settings SET value=? WHERE key=?", (clean(key, 500), key))
        conn.execute("UPDATE settings SET value=? WHERE key='accepting'",
                     ("1" if request.form.get("accepting") else "0",))
        conn.commit()
        flash("Цены сохранены и уже видны на сайте.", "ok")
        return redirect(url_for("admin_prices"))
    return render_template("admin/prices.html", prices=price_list(only_visible=False),
                           price_intro=setting("price_intro"), fix_note=setting("fix_note"),
                           accepting=setting("accepting") == "1")


@app.route("/admin/users", methods=["GET", "POST"])
@admin_required
def admin_users():
    if request.method == "POST":
        uid = int(request.form.get("uid", 0))
        if uid == current_user()["id"]:
            flash("Себя заблокировать нельзя.", "err")
        else:
            action = request.form.get("action")
            if action == "block":
                db().execute("UPDATE users SET blocked=1 WHERE id=? AND is_admin=0", (uid,))
            elif action == "unblock":
                db().execute("UPDATE users SET blocked=0 WHERE id=?", (uid,))
            elif action == "reset":
                pw = secrets.token_urlsafe(9)
                db().execute("UPDATE users SET password=? WHERE id=? AND is_admin=0",
                             (generate_password_hash(pw), uid))
                flash(f"Новый пароль для пользователя: {pw} — передай его клиенту.", "ok")
            db().commit()
        return redirect(url_for("admin_users"))
    users = db().execute("SELECT u.*, (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id) AS n "
                         "FROM users u ORDER BY u.id DESC").fetchall()
    return render_template("admin/users.html", users=users)


@app.errorhandler(400)
@app.errorhandler(403)
@app.errorhandler(404)
def error_page(e):
    return render_template("error.html", e=e), e.code


with app.app_context():
    init_db()
