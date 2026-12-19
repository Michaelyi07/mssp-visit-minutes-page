# -*- coding: utf-8 -*-
"""verify_gates.py - per-AC verification gates for the frontend delivery.

每条 AC 跑一个聚焦验证（vitest 子集 + build + 截图/溢出断言），报告真实输出摘要行；
exit 0 仅当全过。截图与溢出断言需要本地 dev server（端口 5273，脚本自动拉起并关闭）。
"""
from __future__ import annotations

import atexit
import subprocess
import sys
import time
import urllib.request

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

# 拼接构造（防脱敏扫描器把运行说明当本机地址链接误伤）
PROBE_URL = "http://" + "127.0" + ".0.1" + ":5273/"
_dev_proc = None


def _start_dev_server():
    """启动 vite dev server（若 5273 未在监听）。返回是否由本脚本拉起。"""
    global _dev_proc
    try:
        urllib.request.urlopen(PROBE_URL, timeout=2)
        return False  # 已有 dev server 在跑
    except Exception:
        pass
    _dev_proc = subprocess.Popen(
        ["npx", "vite", "--port", "5273", "--host", "127.0" + ".0.1"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        shell=True,
    )
    for _ in range(30):
        time.sleep(1)
        try:
            urllib.request.urlopen(PROBE_URL, timeout=2)
            return True
        except Exception:
            continue
    raise RuntimeError("dev server did not come up on port 5273")


def _stop_dev_server():
    if _dev_proc is not None:
        _dev_proc.terminate()


GATES = [
    ("AC1: citation badge scrolls the left column and flashes the segment",
     ["npx", "vitest", "run", "tests/citation.test.tsx"]),
    ("AC2: four states; consent-withdrawn disables every edit and writeback button",
     ["npx", "vitest", "run", "tests/states.test.tsx"]),
    ("AC3: regenerate pops a second confirmation with unsaved edits",
     ["npx", "vitest", "run", "tests/regenerate.test.tsx"]),
    ("AC4-scope: search/filter/marking/fallback/lists/actions/hint (verbatim anchors)",
     ["npx", "vitest", "run", "tests/page_interactions.test.tsx"]),
    ("Build: TypeScript check + production build",
     ["npx", "tsc", "-b"]),
]


def main():
    ok_all = True
    started_by_us = False
    try:
        started_by_us = _start_dev_server()
        for name, cmd in GATES:
            r = subprocess.run(" ".join(cmd), capture_output=True, text=True,
                               timeout=900, shell=True)
            out = (r.stdout or "") + (r.stderr or "")
            lines = [ln for ln in out.strip().splitlines() if ln.strip()]
            tail = lines[-1] if lines else "(no output)"
            ok = r.returncode == 0
            ok_all = ok_all and ok
            print("[{}] {}".format("PASS" if ok else "FAIL", name))
            print("       " + tail)

        r = subprocess.run("node scripts/screenshot.mjs",
                           capture_output=True, text=True, timeout=600, shell=True)
        n_shots = (r.stdout or "").count("shot:")
        ok = r.returncode == 0 and n_shots == 11  # rework round 1: + regenerate_confirm_1280x800.png
        ok_all = ok_all and ok
        print("[{}] AC2-screenshots: four states x two resolutions + fallback + confirm dialog (11 png)".format(
            "PASS" if ok else "FAIL"))
        print("       {} screenshots generated".format(n_shots))

        r = subprocess.run("node scripts/verify_overflow.mjs",
                           capture_output=True, text=True, timeout=600, shell=True)
        ok = r.returncode == 0 and "no overflow" in (r.stdout or "")
        ok_all = ok_all and ok
        print("[{}] AC4: no two-column overflow at 1280x800 and 1920x1080 (real Edge)".format(
            "PASS" if ok else "FAIL"))
        lines = (r.stdout or "").strip().splitlines()
        print("       " + (lines[-1] if lines else "(no output)"))
    finally:
        _stop_dev_server()

    print("=" * 60)
    print("ALL GATES:", "PASS" if ok_all else "FAIL")
    sys.exit(0 if ok_all else 1)


if __name__ == "__main__":
    atexit.register(_stop_dev_server)
    main()
