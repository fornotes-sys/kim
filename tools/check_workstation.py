"""Isolated browser check for a trusted, unpacked KiM desktop build on Linux."""

import argparse
import os
import secrets
import subprocess
import sys
import tempfile
from pathlib import Path

import pexpect
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "app", type=Path, help="KiM-Admin with private packets and Linux dependencies"
)
parser.add_argument(
    "--engine", choices=["chromium", "firefox", "webkit"], default="chromium"
)
parser.add_argument("--executable", help="Optional browser executable")
args = parser.parse_args()
app = args.app.resolve()
if not sys.platform.startswith("linux") or not __debug__:
    raise SystemExit("Run on Linux with assertions enabled.")
if not (app / "release.txt").is_file() or not (app / "private").is_dir():
    raise SystemExit("Use an unpacked, private build.")
url = "http://127.0.0.1:3010"
pwd = secrets.token_urlsafe(27)


def run(home, initial):
    env = {"PATH": os.environ["PATH"], "HOME": str(home), "LANG": "C.UTF-8"}
    if not initial:
        env["KIM_DRAFTS_DIR"] = str(home / "missing")
    proc = pexpect.spawn(
        "node",
        ["start-local.mjs"],
        cwd=str(app / "admin"),
        env=env,
        encoding="utf-8",
        timeout=12,
        echo=False,
    )
    try:
        if initial:
            proc.expect_exact("ввод скрыт) > ")
            proc.sendline(pwd)
            proc.expect_exact("Повторите пароль > ")
            proc.sendline(pwd)
        proc.expect_exact("Каталог данных")
        assert ("Добавлено — 0" in proc.before) or initial
        return proc
    except (pexpect.ExceptionPexpect, OSError, AssertionError):
        proc.close(force=True)
        raise RuntimeError(
            "Test application did not start or import count changed"
        ) from None


def close(p):
    p.sendcontrol("c")
    p.expect(pexpect.EOF)
    p.close()


def browser(home, browser, step):
    proc = run(home, step == 0)
    try:
        w = browser.new_page(viewport={"width": 1440, "height": 960})
        w.set_default_timeout(10000)
        w.route(
            "**/*",
            lambda route: (
                route.continue_()
                if route.request.url.startswith(url + "/")
                else route.abort()
            ),
        )
        errors = []
        w.on("pageerror", lambda e: errors.append(str(e)[:75]))
        w.on("dialog", lambda dialog: dialog.accept())

        def goto(s):
            r = w.goto(url + s)
            assert r.status == 200 and "noindex" in r.headers.get("x-robots-tag", ""), (
                s,
                r.status,
            )

        def widths():
            for width in [320, 390, 768, 1440]:
                w.set_viewport_size({"width": width, "height": 920})
                w.wait_for_timeout(90)
                assert w.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth+1"
                ), (
                    width,
                    w.url.split("/admin/")[-1],
                    w.evaluate("document.documentElement.scrollWidth"),
                )

        goto("/admin/today")
        assert "/login" in w.url
        widths()
        w.fill("[name=password]", pwd)
        w.click('button[type=submit],form[action="/admin/login"] button')
        w.wait_for_url("**/admin/today")
        widths()
        assert w.locator(".preview-links a").count() == 2
        assert "Статьи · 200" in w.locator(".review-summary").inner_text()
        assert "Выпуски · 52" in w.locator(".review-summary").inner_text()
        w.click('.review-caption a')
        w.wait_for_load_state("networkidle")
        widths()
        assert w.locator("article.review-item").count() == 25
        w.click('.review-kinds a[href$="type=series"]')
        w.click('.review-filters a[href$="filter=unread"]')
        w.wait_for_load_state("networkidle")
        assert w.locator('.review-kinds a[aria-current=page] b').inner_text() == "52"
        assert not w.locator('article[data-kind=articles]').count()
        goto("/admin/today")
        w.click('.preview-links a[href="/admin/articles"]')
        assert w.locator(".ar-tabs a b").first.text_content() == "200"
        widths()
        w.click('a[href="/admin/articles/series"]')
        assert w.locator("article").count() == 52
        assert "с текстом 52" in w.locator("main").inner_text()
        widths()
        w.fill("[name=find]", "V05")
        w.click("form.series-filters button")
        w.wait_for_load_state("networkidle")
        assert w.locator("article").count() == 1
        w.click('article a[href^="?id=V05"]')
        w.wait_for_url("**/admin/articles/series?id=V05*")
        w.wait_for_load_state("networkidle")
        widths()
        field = w.locator(".series-editor textarea")
        note = "Правка перед проверкой выпуска."
        if step == 0:
            assert len(field.input_value().split()) > 240
            assert w.request.get(url + "/materials/?edition=V05").status == 404
            w.click('.series-tools a[href*="/preview/V05"]')
            w.wait_for_load_state("networkidle")
            w.click("form [value=read]")
            w.wait_for_load_state("networkidle")
            assert "Вы прочитали" in w.locator(".series-readers").inner_text()
            field.fill(field.input_value() + "\n\n" + note)
            assert w.locator(".series-unsaved").is_visible()
            assert w.locator("button[value=check]").is_disabled()
            w.fill(".series-editor [name=date]", "2020-01-02")
            w.click(".series-editor [value=save]")
            w.wait_for_load_state("networkidle")
        if step == 1:
            assert "Вы ещё не читали" in w.locator(".series-readers").inner_text()
            assert "Администратор" in w.locator(".series-history").text_content()
            w.check(".series-editor [name=confirm]")
            w.click(".series-editor [value=approvePublish]")
            w.wait_for_load_state("networkidle")
            field.fill("Правки, которые ждут согласования.")
            w.click(".series-editor [value=save]")
            w.wait_for_load_state("networkidle")
        if step == 0:
            assert note in field.input_value()
        else:
            assert "ждут согласования" in field.input_value()
            assert "Вы ещё не читали" in w.locator(".series-readers").inner_text()
            assert w.locator(".series-history > details").count() == 2
            assert "Администратор" in w.locator(".series-history").text_content()
            if step == 3:
                w.click(".series-history > summary")
                previous = w.locator(".series-history > details").last
                previous.locator("summary").click()
                previous.locator('[name=confirm]').check()
                previous.locator("button[value=restore]").click()
                w.wait_for_load_state("networkidle")
                assert len(field.input_value().split()) > 240 and note not in field.input_value()
                assert "Версия 4" in w.locator(".series-readers").inner_text()
                assert w.locator(".series-history > details").count() == 3
            goto("/materials/?edition=V05")
            assert w.locator(".series-history, [name=csrf]").count() == 0
            assert note in w.locator("article").inner_text()
            assert "ждут согласования" not in w.locator("article").inner_text()
        goto("/admin/articles?id=101")
        widths()
        form = w.locator("form.ar-review")
        change = "Для локальной проверки учтена редакционная пометка."
        if step == 0:
            form.locator("details > summary").first.click()
            body = form.locator("textarea[name=body]")
            body.fill(body.input_value() + "\n\n" + change)
            form.locator("button[value=save]").click()
            w.wait_for_load_state("networkidle")
            assert change in form.locator("textarea[name=body]").input_value()
        elif step == 1:
            assert change in form.locator("textarea[name=body]").input_value()
            form.locator("details > summary").first.click()
            for fld, value in [
                ("author", "Автор для проверки"),
                ("sourceNote", "Источник для проверки"),
                ("rightsNote", "Учебный выпуск"),
                ("responsible", "Тестовый редактор"),
                ("reviewDate", "2099-12-29"),
                ("reviewer", "Тестовая подпись"),
            ]:
                form.locator("[name=" + fld + "]").fill(value)
            for fld in ["verified", "rightsOK", "linksOK"]:
                form.locator("[name=" + fld + "]").check()
            form.locator("button[value=approvePublish]").click()
            w.wait_for_load_state("networkidle")
        if step > 0:
            assert w.locator(".ar-options .ar-ok").count() == 1
            link = w.locator('.ar-options a[target="_blank"]').get_attribute("href")
            goto(link)
            assert change in w.locator("body").inner_text()
        goto("/admin/notes")
        widths()
        assert w.locator(".note-item").count() == 10
        target = w.locator(".note-item").filter(
            has=w.locator('[name=selected][value="DEMO-001"]')
        )
        if step == 0:
            target.locator("summary").first.click()
            target.locator('button[value="done"]').click()
            w.wait_for_load_state("networkidle")
        assert "осталось 36" in target.locator(".nd-status").text_content()
        goto("/admin/visibility")
        assert w.locator('form[action="/admin/visibility/indexing"]').count() == 0
        goto("/admin/backups")
        assert "Backup-KiM" in w.locator("body").inner_text()
        assert not errors, "Page execution error"
        assert w.request.get(url + "/sitemap.xml").status == 404
        assert "Disallow: /" in w.request.get(url + "/robots.txt").text()
        assert w.request.post(url + "/notes").status == 503
        print("step", step, "ok", flush=True)
    finally:
        try:
            if "w" in locals():
                w.close()
        finally:
            close(proc)


with tempfile.TemporaryDirectory() as h, sync_playwright() as pw:
    home = Path(h) / "Редакция на компьютере"
    home.mkdir()
    b = getattr(pw, args.engine).launch(executable_path=args.executable, headless=True)
    for step in range(3):
        browser(home, b, step)

    def cli(home, op, *args):
        r = subprocess.run(
            ["node", "workstation.mjs", op, *map(str, args)],
            cwd=app / "admin",
            env={"PATH": os.environ["PATH"], "HOME": str(home), "LANG": "C.UTF-8"},
            check=False,
            capture_output=True,
            timeout=25,
        )
        assert r.returncode == 0, (op, r.stderr.decode()[:105])

    cli(home, "backup")
    copy = next((home / "KiM-Backups").glob("KiM-*"))
    other = Path(h) / "Проверка переноса"
    other.mkdir()
    cli(other, "restore", copy, home / ".kim-editor-200/local.key")
    browser(other, b, 3)
    b.close()
print("local UI ok")
