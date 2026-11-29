"""Собирает index.html портфолио. Запуск: python build.py"""
import html, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
e = html.escape
FONT = open("fonts.css", encoding="utf8").read()
YT = "https://www.youtube.com/@mopsik.yt.2000"
G = "https://vilam0652-hue.github.io/"
anim = [("biker", "Прыжок через каньон", "Мотоцикл, грязь из-под колёс, гнущиеся доски и замедление у шлема. 12 секунд.", "Готово"),
        ("goose", "Почему дед боится гусей", "Дед находит старое фото и вспоминает, кто получил медаль вместо него. 17 секунд.", "Готово"),
        ("shram_plane", "Шрам", "Будущий фильм на минуту: самолёт, пролёт над городом, посадка в поле. Здесь черновой фрагмент.", "В работе"),
        ("ep1", "Мне выпала отмена", "Первая серия, снятая прямо в Roblox Studio.", "Превью")]
stories = [("s1-welder", "Сварщик"), ("s2-courier", "Курьер"), ("s7-guard", "Охранник и балерина"), ("s8-knock", "Три удара"), ("s9-baker", "Пекарь"), ("s17-bun", "Одна булочка"), ("s18-swing", "Пустые качели"), ("s16-ballet", "Балерина"), ("s5-waiting", "Жди. Я к вечеру"), ("s4-watch", "Что внутри часов"), ("dog", "Зачем собака крутится"), ("s15-trailer", "Их осудили зря, трейлер")]
facts = [(13, "Молния горячее поверхности Солнца"), (14, "Самая большая пустыня не Сахара"), (15, "Алмазные дожди на Юпитере и Сатурне"), (16, "Большой Барьерный риф"), (17, "Металл, который тает в руке"), (18, "Лягушка, которая замерзает и оживает"), (19, "У коров есть лучшие подруги"), (20, "Бабочки пробуют еду лапками"), (21, "Нос различает триллион запахов"), (22, "Оксфорд старше империи ацтеков"), (23, "Самая короткая война"), (24, "Единорог, символ Шотландии"), (25, "Как называется стая фламинго"), (26, "Чайная ложка нейтронной звезды"), (27, "Число больше атомов на Земле"), (28, "Человек и банан"), (29, "Эффект Мпембы"), (30, "Кубики вомбата"), (31, "Выдры держатся за лапки")]
games = [("k_bust", "3D Bust", "Неоновая головоломка из кубиков на поле 8×8."), ("k_merge", "Фруктовое слияние", "Физика и английские названия фруктов."), ("k_space", "Звёздный рейс", "3D-полёт сквозь астероиды."), ("k_breakout", "Стеклобой", "Арканоид на 15 уровней."), ("k_balloons", "Шарики-примеры", "Лопай шарик с правильным ответом.")]
gown = [("hameleon", "Хамелеон", "Игра на блеф и догадку для компании.", "demo/hameleon.html"), ("tennis", "Настольный теннис", "Матч от первого лица. Играть с компьютера.", "demo/tennis.html"), ("poligon", "Полигон", "Песочница, где программу собирают из блоков.", "demo/poligon/index.html")]
apps = [("k_buddy", "Бадди", "Курс английского: 12 разделов и 60 уроков."), ("k_multiply", "Таблица-Турбо", "Таблица умножения с картой пробелов."), ("k_words", "Грамотей", "Орфография: 9 тем, 461 задание."), ("k_world", "Знайка", "Окружающий мир: 254 вопроса с объяснениями."), ("ocenki", "Мои оценки", "Дневник оценок для Android: сколько пятёрок до «5».", G + "mon4a/")]
sites = [("kaplya", "Капля", "Витрина из десяти игр и учебных приложений. Вход по логину.", G + "3dpremium56/"), ("kanikuly", "Отсчёт до каникул", "Сколько осталось до отдыха. Данные хранятся только в твоём браузере.", "demo/kanikuly.html"), ("leto", "Summer Metaverse", "Летний промосайт с анимацией.", "demo/leto.html"), ("shrifty", "Витрина шрифтов", "Подбор шрифта по названию и виду.", "demo/shrifty.html"), ("rblxor", "RBLXOR", "Фан-сайт сообщества. Неофициальный, с Roblox не связан.", ""), ("wiki", "Rooblox Wiki", "Фан-справочник. Неофициальный, с Roblox не связан.", "")]
price = [("Ролики с историей", "Сюжет, озвучка и субтитры входят в цену.", [("до 20 секунд", "150 ₽"), ("20–30 секунд", "200 ₽"), ("31–60 секунд", "300 ₽")]),
 ("3D-анимация", "Блочные герои, сцена, свет и звук. Срок 2–6 дней.", [("10–20 секунд", "от 400 ₽"), ("до минуты", "от 900 ₽")]),
 ("Монтаж", "Твоё видео или голос, я собираю.", [("монтаж до минуты", "от 150 ₽"), ("озвучка ИИ-голосом", "от 150 ₽"), ("субтитры", "от 100 ₽")]),
 ("Сайты", "Работают на телефоне и компьютере. Срок 2–5 дней.", [("одна страница", "от 700 ₽"), ("портфолио, 3–5 разделов", "от 1 200 ₽")]),
 ("Игры и приложения", "Одна понятная механика или твой сайт в виде APK.", [("браузерная игра", "от 1 000 ₽"), ("APK из готового сайта", "от 500 ₽"), ("Telegram-бот", "от 300 ₽")]),
 ("3D и дизайн", "Модель, комната или оформление. Срок 1–5 дней.", [("3D-модель по фото", "от 500 ₽"), ("3D-комната", "от 1 000 ₽"), ("презентация до 10 слайдов", "от 300 ₽"), ("мини-брендбук", "от 1 000 ₽")])]


def wide(items):
    o = ""
    for t in items:
        k, n, d = t[:3]
        u = t[3] if len(t) > 3 else ""
        ext = ' target="_blank" rel="noopener"' if u.startswith("http") else ""
        a, b = (f'a class="w" href="{e(u)}"{ext}', "a") if u else ('div class="w"', "div")
        o += f'<{a}><img src="img/{k}.jpg" alt="Экран: {e(n)}" width="800" height="500" loading="lazy"><b>{e(n)}</b><span>{e(d)}</span>' + ("<i>Открыть</i>" if u else "") + f"</{b}>"
    return o


def tall(items, pre=""):
    return "".join(f'<figure><img src="img/{pre}{k}.jpg" alt="Кадр: {e(n)}" width="405" height="720" loading="lazy"><figcaption>{e(n)}</figcaption></figure>' for k, n in items)


reel = "".join(f'<figure><video src="vid/{k}.mp4" poster="img/{k}.jpg" muted loop playsinline preload="none" controls aria-label="{e(n)}"></video><figcaption><em class="{"wip" if s == "В работе" else "ok"}">{s}</em><b>{n}</b><span>{d}</span></figcaption></figure>' for k, n, d, s in anim)
prices = "".join(f"<article><h3>{n}</h3><p>{d}</p><dl>" + "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in it) + "</dl></article>" for n, d, it in price)
flist = "".join(f"<li>{e(n)}</li>" for _, n in facts)
videos = len(facts) + len(stories) + len(anim) + 1
ngames, nsites = len(games) + len(gown), len(sites)
body = f"""<header class="top"><a class="logo" href="#start">Вильям</a><nav aria-label="Разделы"><a href="#anim">Анимация</a><a href="#shorts">Шортсы</a><a href="#games">Игры</a><a href="#apps">Приложения</a><a href="#sites">Сайты</a><a href="#design">3D</a><a class="cta" href="#price">Услуги и цены</a></nav></header>
<main id="start">
<section class="hero"><div><h1>Вильям</h1><p class="lead">Делаю анимации, ролики, игры, приложения и сайты. Работаю вместе с ИИ: идея, сюжет и отбор мои.</p><p class="btns"><a class="b1" href="#price">Посмотреть цены</a><a class="b2" href="{YT}" target="_blank" rel="noopener">Канал на YouTube</a></p></div>
<div class="stage"><video src="vid/biker.mp4" poster="img/biker.jpg" autoplay muted loop playsinline aria-label="Байкер прыгает через каньон"></video><video src="vid/goose.mp4" poster="img/goose.jpg" autoplay muted loop playsinline aria-label="Дед и гусь"></video></div></section>
<ul class="nums"><li><b>{videos}</b>видеоработ</li><li><b>{ngames}</b>игр</li><li><b>{len(apps)}</b>учебных приложений</li><li><b>{nsites}</b>сайтов</li></ul>
<section id="anim"><h2>Анимация</h2><p class="sub">Блочные герои, настоящая физика и свет. Ролики здесь без звука.</p><div class="reel">{reel}</div></section>
<section id="shorts"><h2>Шортсы</h2><p class="sub">Истории из жизни с неожиданным финалом. «Сварщик» набрал 22 тысячи просмотров за первые сутки.</p><div class="tall">{tall(stories)}</div><h3>Удивительные факты</h3><ul class="facts">{flist}</ul>
<h3>Длинное видео</h3><figure class="room"><img src="img/long1.jpg" alt="Кадр из длинного видео" width="960" height="540" loading="lazy"><figcaption>«5 людей, которых осудили зря»</figcaption></figure></section>
<section id="games"><h2>Игры</h2><p class="sub">Первые три открываются прямо здесь. Остальные собраны в <a href="{G}3dpremium56/" target="_blank" rel="noopener">«Капле»</a>.</p><div class="grid">{wide(gown)}{wide(games)}</div></section>
<section id="apps"><h2>Приложения</h2><p class="sub">Учёба для начальной школы на Android.</p><div class="grid">{wide(apps)}</div></section>
<section id="sites"><h2>Сайты</h2><div class="grid">{wide(sites)}</div></section>
<section id="design"><h2>3D и дизайн</h2><figure class="room"><img src="img/room.jpg" alt="3D-комната с подвесным креслом, диваном и кухней" width="1400" height="648" loading="lazy"><figcaption>Комната собрана в Blender по фотографиям.</figcaption></figure><p class="sub">Ещё есть презентация «Эволюция ИИ» на 12 слайдов и брендбуки.</p></section>
<section id="price"><h2>Услуги и цены</h2><p class="sub">Цены мы ставим сами. «От» значит, что точную сумму назову после обсуждения идеи, до начала работы.</p><div class="pr">{prices}</div><p class="fix"><b>Правки.</b> Первая мелкая бесплатно, каждая следующая 50 ₽.</p></section>
<section id="order"><h2>Как заказать</h2><ol><li>Напиши идею и что нужно: ролик, сайт, игра.</li><li>Я называю цену и срок.</li><li>Присылаю черновик. Видео с водяным знаком.</li><li>Если всё нравится, оплата.</li><li>Отправляю готовую работу.</li></ol><p class="sub">Если тебе нет 18, сначала спроси разрешения у родителей. Написать можно в комментариях на канале.</p><p class="btns"><a class="b1" href="{YT}" target="_blank" rel="noopener">Открыть канал</a></p></section>
</main><footer>Вильям, 2026. Название Roblox принадлежит его владельцу, работы с ним официально не связаны.</footer>"""
CSS = open("style.css", encoding="utf8").read()
JS = 'if(matchMedia("(prefers-reduced-motion:reduce)").matches)document.querySelectorAll("video[autoplay]").forEach(function(v){v.removeAttribute("autoplay");v.pause()})'
page = f'<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Вильям: портфолио</title><link rel="icon" href="icon.svg"><meta name="description" content="Анимации, ролики, игры, приложения и сайты. Услуги и цены."><style>{FONT}{CSS}</style></head><body>{body}<script>{JS}</script></body></html>'
open("index.html", "w", encoding="utf8").write(page)
print("нет файлов:", [p for p in set(re.findall(r'(?:src|href|poster)="((?:img|vid|demo)/[^"]+)"', body)) if not os.path.exists(p)])
