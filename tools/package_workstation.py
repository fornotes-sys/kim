"""Build the private desktop edition outside Git. No desktop data or passwords."""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKETS = {
    "KiM-Series-158.json": "87dba41c42cc8f50a2a46cbc7788a0b214b9b4622539451e36a7a10c38aa09f4",
    "KiM-Drafts-125-160.json": "cc2897558ac6eeca9fcead79a0abdb88ad68c2c6099b988bc52d74abb14a4e29",
    "KiM-Drafts-161-200.json": "7ba20cb7867fc548ab7017e6ae50eb83f568b06a8fe0fa9819bc6c1915044dfb",
}
EXTRA = {
    "project/editorial-100.tsv",
    "project/adults-90/month.json",
    "project/adults-90/releases.tsv",
    "project/wordstat/annual.tsv",
    "project/source-review.tsv",
    "project/search-map.tsv",
}
CMD = r"""@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
if not exist "admin\start-local.mjs" goto extract
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>nul
if errorlevel 1 goto missing
cd admin
if exist node_modules\.kim-161 goto ready
echo При первом запуске нужен интернет для загрузки компонентов.
call npm ci --no-audit --no-fund --omit=dev --ignore-scripts
if errorlevel 1 goto fail
echo ok>node_modules\.kim-161
:ready
set "KIM_DRAFTS_DIR="
node COMMAND
if errorlevel 1 goto fail
FINISH
exit /b 0
:extract
echo Распакуйте весь архив и запустите программу из распакованной папки.
goto fail
:missing
echo Установите Node.js 24 или новее вместе с npm с https://nodejs.org/
:fail
pause
exit /b 1
"""


def allowed(path):
    name = path.as_posix()
    if name.startswith("admin/") and len(path.parts) == 2:
        if re.search(
            r"^admin/(audit-|check-|mock-|make-demo|test[.-]|rehearse|mail-fixture|local-preview|demo-sample|capacity)|\.test\.",
            name,
        ):
            return False
        return path.suffix in {".mjs", ".ejs", ".js", ".css", ".tsv", ".json"}
    if name.startswith("docs/") and not name.startswith("docs/admin/"):
        return (
            name.startswith("docs/assets/fonts/") and path.suffix == ".txt"
        ) or path.suffix.lower() in {
            ".html",
            ".js",
            ".css",
            ".jpg",
            ".jpeg",
            ".png",
            ".webp",
            ".svg",
            ".woff",
            ".woff2",
            ".ttf",
            ".ico",
        }
    if name.startswith("project/pilot/"):
        return path.suffix in {".md", ".json", ".html"} and path.name != "README.md"
    return name in EXTRA or (
        name.startswith("project/next/") and path.suffix == ".json"
    )


# Optional one-click Windows distribution. Never copy a developer's node_modules.
NODE_ZIP_SHA = "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc"
NODE_EXE_SHA = "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e"


def add_windows(z, prefix, runtime):
    if hashlib.sha256(runtime.read_bytes()).hexdigest() != NODE_ZIP_SHA:
        raise ValueError("Check the original node-v24.24.0-win-x64.zip")
    with zipfile.ZipFile(runtime) as node:
        exe = node.read("node-v24.24.0-win-x64/node.exe")
        if hashlib.sha256(exe).hexdigest() != NODE_EXE_SHA:
            raise ValueError("Node executable mismatch")
        z.writestr(prefix + "runtime/node.exe", exe)
        z.writestr(
            prefix + "runtime/LICENSE", node.read("node-v24.24.0-win-x64/LICENSE")
        )
    with tempfile.TemporaryDirectory() as d:
        build = Path(d)
        for f in ["package.json", "package-lock.json"]:
            shutil.copyfile(ROOT / "admin" / f, build / f)
        subprocess.run(
            [
                "npm",
                "ci",
                "--os=win32",
                "--cpu=x64",
                "--omit=dev",
                "--ignore-scripts",
                "--no-audit",
                "--no-fund",
                "--prefer-offline",
            ],
            check=True,
            cwd=build,
        )
        modules = build / "node_modules"
        if not (modules / "@img/sharp-win32-x64/lib/sharp-win32-x64.node").is_file():
            raise ValueError("Windows image support missing")
        for p in sorted(modules.rglob("*")):
            rel = p.relative_to(modules)
            if set(rel.parts) & {".bin", "test", "tests", "__tests__", ".github"}:
                continue
            if p.is_symlink():
                raise ValueError("Unexpected installation link")
            if p.is_file():
                z.write(p, prefix + "admin/node_modules/" + rel.as_posix())


def package(source, out, release, runtime):
    if not re.fullmatch("[0-9a-f]{40}", release):
        raise ValueError("Supply the Git SHA of the actual build")
    if ROOT in out.parents or ROOT in source.parents or out.suffix != ".zip":
        raise ValueError("Keep the private inputs and archive outside the checkout")
    files = (
        subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
        .decode()
        .split("\0")
    )
    selected = {Path(p) for p in files if p and allowed(Path(p))}
    for name, expected in PACKETS.items():
        p = source / name
        if p.is_symlink() or hashlib.sha256(p.read_bytes()).hexdigest() != expected:
            raise ValueError("Unexpected packet")
    prefix = "KiM-Admin/"
    with zipfile.ZipFile(out, "x", zipfile.ZIP_DEFLATED, compresslevel=8) as z:

        def add(name, text):
            z.writestr(prefix + name, text.replace("\n", "\r\n").encode("utf-8"))

        for path in sorted(selected):
            p = ROOT / path
            if p.is_symlink() or ROOT not in p.resolve().parents:
                raise ValueError("Pack only regular files in this checkout")
            z.write(p, prefix + path.as_posix())
        for name in PACKETS:
            z.write(source / name, prefix + "private/" + name)
        launcher = CMD
        if runtime:
            add_windows(z, prefix, runtime)
            launcher = (
                CMD[: CMD.index("node -e")]
                + r"""if not exist "runtime\node.exe" goto extract
if not exist "admin\node_modules\express\package.json" goto extract
cd admin
set "NODE_OPTIONS="
set "NODE_PATH="
set "KIM_DRAFTS_DIR="
"..\runtime\node.exe" COMMAND
if errorlevel 1 goto fail
FINISH
exit /b 0
:extract
echo Распакуйте весь архив. Проверьте папки runtime и admin.
:fail
pause
exit /b 1
"""
            )
        for verb, command in [
            ("Start", "start-local.mjs"),
            ("Backup", "workstation.mjs backup"),
            ("Verify", "workstation.mjs verify"),
            ("Restore", "workstation.mjs restore"),
        ]:
            add(
                verb + "-KiM.cmd",
                launcher.replace("COMMAND", command).replace(
                    "FINISH", "" if verb == "Start" else "pause"
                ),
            )
        add("release.txt", release + "\n")
        manual = (ROOT / "tools/workstation-ru.txt").read_text(encoding="utf-8")
        if runtime:
            manual = (
                manual[: manual.index("1. Распакуйте")]
                + """1. Распакуйте весь архив в отдельную папку, например «Документы».
   Сборка предназначена для Windows x64. Node.js и компоненты уже внутри.
   Для запуска ничего дополнительно устанавливать не нужно.
2. Дважды щёлкните Start-KiM.cmd. """
                + manual[manual.index("Задайте пароль") :]
            )
        add("KiM.txt", manual)
    with zipfile.ZipFile(out) as z:
        names = z.namelist()
        if z.testzip() or len(set(names)) != len(names):
            raise ValueError("Invalid archive")
        for name, expected in PACKETS.items():
            if (
                hashlib.sha256(z.read(prefix + "private/" + name)).hexdigest()
                != expected
            ):
                raise ValueError("Packet mismatch")
        if len({n.casefold() for n in names}) != len(names):
            raise ValueError("Case-insensitive path collision")
        if any(
            re.search(r"\.sqlite|\.key$|\.pem$|/\.env|/docs/admin/", n) for n in names
        ):
            raise ValueError("Unexpected archive entry")
    print(
        json.dumps(
            {
                "files": len(names),
                "bytes": out.stat().st_size,
                "sha256": hashlib.sha256(out.read_bytes()).hexdigest(),
            }
        )
    )


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("release")
    parser.add_argument(
        "--windows", type=Path, help="Official node-v24.24.0-win-x64.zip"
    )
    args = parser.parse_args()
    package(args.source.resolve(), args.output.resolve(), args.release, args.windows)
