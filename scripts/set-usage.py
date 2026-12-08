#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""更新 usage.json 里某个分区（或分区里的某条小进度）。

示例：
  # 更新 Grok Bot 分区本身
  python3 scripts/set-usage.py grokbot --used-pct 35 --reset "1/8 14:00 北京" --updated "1/5 09:00 北京"

  # 更新 Claude 分区里的「本周」
  python3 scripts/set-usage.py claude --meter 本周 --used-pct 42 --reset "周四 13:00 重置"

  # 改分区右上角的提醒文字；传空字符串可清空
  python3 scripts/set-usage.py claude --warning "按当前速度周三晚用完"

  # 把 used_pct 设为未知（显示「待截图」）
  python3 scripts/set-usage.py claude --meter 当前会话 --clear-pct

分区可以用 id，也可以用 name。默认改脚本上一级目录里的 usage.json，用 --file 指定别的文件。
"""
import argparse
import json
import os
import sys
import tempfile

DEFAULT_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "usage.json")


def find_section(data, key):
    for s in data.get("sections", []):
        if key in (s.get("id"), s.get("name")):
            return s
    return None


def find_meter(section, key):
    for m in section.get("sub_meters") or []:
        if m.get("name") == key:
            return m
    return None


def parse_pct(text):
    v = float(text.rstrip("%"))
    if not 0 <= v <= 100:
        raise argparse.ArgumentTypeError("used_pct 要在 0 到 100 之间")
    return int(v) if v.is_integer() else v


def main(argv=None):
    ap = argparse.ArgumentParser(description="更新 usage.json 里的用量")
    ap.add_argument("section", help="分区的 id 或 name，例如 claude / grokbot / chatgpt")
    ap.add_argument("--meter", help="分区里某条小进度的 name，例如 本周；不写就改分区本身")
    ap.add_argument("--used-pct", type=parse_pct, help="已用百分比，0–100")
    ap.add_argument("--clear-pct", action="store_true", help="把 used_pct 设为 null（未知）")
    ap.add_argument("--reset", help="重置时间文字")
    ap.add_argument("--updated", help="更新时间文字；写在分区上，右上角显示「更新于 …」")
    ap.add_argument("--detail", help="小进度下面的补充文字，例如 剩 $80 / $100")
    ap.add_argument("--warning", help="分区右上角的提醒文字")
    ap.add_argument("--file", default=DEFAULT_FILE, help="usage.json 路径（默认：仓库根目录的 usage.json）")
    a = ap.parse_args(argv)

    if a.used_pct is not None and a.clear_pct:
        ap.error("--used-pct 和 --clear-pct 只能用一个")
    if all(x is None for x in (a.used_pct, a.reset, a.updated, a.detail, a.warning)) and not a.clear_pct:
        ap.error("至少给一个要改的字段")

    try:
        with open(a.file, encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, ValueError) as e:
        sys.exit(f"读不到 {a.file}：{e}")

    section = find_section(data, a.section)
    if section is None:
        ids = ", ".join(str(s.get("id") or s.get("name")) for s in data.get("sections", []))
        sys.exit(f"找不到分区「{a.section}」。现有分区：{ids}")

    target = section
    if a.meter:
        target = find_meter(section, a.meter)
        if target is None:
            names = ", ".join(str(m.get("name")) for m in section.get("sub_meters") or [])
            sys.exit(f"分区「{a.section}」里找不到「{a.meter}」。现有条目：{names or '（没有 sub_meters）'}")

    if a.used_pct is not None:
        target["used_pct"] = a.used_pct
    if a.clear_pct:
        target["used_pct"] = None
    if a.reset is not None:
        target["reset"] = a.reset
    if a.detail is not None:
        target["detail"] = a.detail
    # 更新时间显示在分区标题行，所以总是写到分区上
    if a.updated is not None:
        section["updated"] = a.updated
    if a.warning is not None:
        section["warning"] = a.warning

    d = os.path.dirname(os.path.abspath(a.file))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".usage.", suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, a.file)
    where = a.section + (f" / {a.meter}" if a.meter else "")
    print(f"已更新 {where} → {a.file}")


if __name__ == "__main__":
    main()
