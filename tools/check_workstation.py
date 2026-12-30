"""Isolated browser check for a trusted, unpacked KiM desktop build on Linux."""

import argparse
import json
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


def portable_copies(home):
    return set((home / "KiM-Backups").glob("KiM-*"))


def check_copy(folder):
    assert folder.is_dir() and not folder.is_symlink()
    assert not list(folder.rglob("*.key"))
    assert (folder / "manifest.json").is_file()
    for db in ["kim.sqlite", "subscriptions.sqlite"]:
        assert (folder / db).is_file()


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
            w.wait_for_load_state("load")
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
        if step == 0:
            w.click(".proof-tools summary")
            widths()
            with w.expect_download() as download:
                w.click(".proof-tools button", no_wait_after=True)
            assert download.value.suggested_filename == "KiM-Review-252.html"
            manuscript = home / "Review.html"
            download.value.save_as(manuscript)
            reader = browser.new_page(viewport={"width": 1440, "height": 940})
            reader.set_default_timeout(10000)
            requests = []
            reader.on("pageerror", lambda e: errors.append(str(e)[:75]))
            reader.on("request", lambda r: requests.append(r.url.split(":")[0]))
            reader.on("dialog", lambda dialog: dialog.accept())
            reader.goto(manuscript.as_uri())
            assert reader.locator("#list button").count() == 252
            assert reader.locator("#save").is_disabled()
            for width in [320, 390, 768, 1440]:
                reader.set_viewport_size({"width": width, "height": 920})
                assert reader.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            reader.select_option("#kind", "article")
            assert reader.locator("#list button").count() == 200
            reader.click('#list button[data-id="102"]')
            message = "Замечание к статье <i>без разметки</i>"
            reader.fill("#note", message)
            reader.select_option("#kind", "series")
            assert reader.locator("#list button").count() == 52
            reader.click('#list button[data-id="V06"]')
            reader.click("#amend summary")
            text = reader.locator("#body").input_value()
            correction = "Предложение после вычитки."
            reader.fill("#body", text + "\n\n" + correction)
            with reader.expect_download() as returned:
                reader.click("#save", no_wait_after=True)
            feedback = home / "Feedback.json"
            returned.value.save_as(feedback)
            assert len(json.loads(feedback.read_text())["items"]) == 2
            reader.reload()
            reader.set_input_files("#resume", feedback)
            reader.wait_for_selector("#only:checked")
            assert reader.locator("#list button").count() == 2
            reader.click('#list button[data-id="102"]')
            assert reader.locator("#note").input_value() == message
            reader.click('#list button[data-id="V06"]')
            assert correction in reader.locator("#body").input_value()
            assert not {"https", "http"}.intersection(requests)
            reader.close()
            w.click('.proof-tools a')
            w.wait_for_selector('input[name="feedback"]')
            widths()

            def receive(path):
                w.set_input_files('input[name="feedback"]', path)
                w.click('form[action$="/import"] button')
                w.wait_for_load_state("networkidle")
                return w.locator("main [role=status]").inner_text()

            assert "Добавлено — 2" in receive(feedback)
            assert "Повторов — 2" in receive(feedback)
            assert w.locator("[data-state=pending]").count() == 2
            w.locator('article').filter(has_text="102").locator("a").click()
            assert w.locator(".proof-copy").inner_text() == message
            assert not w.locator(".proof-copy i, [value=accept]").count()
            w.click('button[value="review"]')
            w.wait_for_load_state("networkidle")
            w.click('article[data-state=pending] a')
            w.wait_for_selector(".proof-compare")
            widths()
            assert w.locator(".proof-compare mark").last.inner_text().strip() == correction
            w.check(".proof-decision [name=confirm]")
            w.click('button[value="accept"]')
            w.wait_for_selector("main [role=status]")
            w.wait_for_load_state("networkidle")
            assert "Сохранён новый черновик" in w.locator("main [role=status]").inner_text()
            previous = json.loads(feedback.read_text())
            previous["items"][1]["note"] = "К прежней версии"
            feedback.write_text(json.dumps(previous, ensure_ascii=False))
            assert "к прежним версиям — 1" in receive(feedback)
            w.click("article[data-state=stale] a")
            assert not w.locator("[value=accept]").count()
            w.click("[value=dismiss]")
            w.wait_for_load_state("networkidle")
            assert not w.locator("article[data-state]").count()
            goto("/admin/articles/desk")
        else:
            goto("/admin/articles/proof?closed=1")
            assert w.locator("article[data-state]").count() == 3
            assert w.locator("article[data-state=accepted]").count() == 1
            goto("/admin/articles/series?id=V06")
            assert "Предложение после вычитки." in w.locator(".series-editor textarea").input_value()
            assert w.request.get(url + "/materials/?edition=V06").status == 404
            goto("/admin/articles/desk")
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
        target.locator(".nd-status").filter(has_text="осталось 36").wait_for(state="attached")
        goto("/admin/visibility")
        assert w.locator('form[action="/admin/visibility/indexing"]').count() == 0
        goto("/admin/backups")
        portable = w.locator("#portable")
        portable.locator("summary").click()
        for command in ["Backup-KiM", "Verify-KiM", "Restore-KiM"]:
            assert command in portable.inner_text()
        portable.locator("summary").click()
        cards = portable.locator("[data-portable-id]")

        def action(name):
            # Every action redirects back to the same URL. Wait for a new
            # document even if the previous one already had the same fragment.
            with w.expect_event(
                "framenavigated", predicate=lambda f: f == w.main_frame, timeout=30000
            ):
                portable.locator(f'[name=action][value="{name}"]').click(timeout=30000)
            w.wait_for_load_state("load")
            assert w.url.split("#")[0] == url + "/admin/backups"
            portable.wait_for()

        if step == 0:
            assert not portable_copies(home)
            portable.locator("[value=enable]").wait_for()
            action("create")
            assert w.url.endswith("#portable")
            cards.wait_for()
            (created,) = portable_copies(home)
            check_copy(created)
            assert created.name in portable.inner_text()
            assert str(home) not in portable.inner_text()
            widths()
            action("verify")
            portable.locator("[role=status]").filter(has_text="Проверка пройдена").wait_for()
            action("enable")
            portable.locator("[value=disable]").wait_for()
            assert portable_copies(home) == {created}
        elif step == 1:
            cards.wait_for()
            assert len(portable_copies(home)) == 1
            action("disable")
            portable.locator("[value=enable]").wait_for()
        elif step == 2:
            portable.locator("[value=enable]").wait_for()
            assert len(portable_copies(home)) == 1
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

    earlier = portable_copies(home)
    cli(home, "backup")
    (copy,) = portable_copies(home) - earlier
    check_copy(copy)
    other = Path(h) / "Проверка переноса"
    other.mkdir()
    key = home / ".kim-editor-200/local.key"
    cli(other, "verify", copy, key)
    assert not (other / ".kim-editor-200").exists()
    cli(other, "restore", copy, key)
    browser(other, b, 3)
    b.close()
print("local UI ok")
