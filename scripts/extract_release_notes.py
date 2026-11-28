#!/usr/bin/env python3
"""
Extract structured bilingual-friendly GitHub Release notes for FocusBrake from CHANGELOG.md,
with fallback to git commit history when a version heading is absent.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run_git(args: list[str]) -> str:
    try:
        res = subprocess.run(
            ["git", "-C", str(ROOT), *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        return res.stdout.strip()
    except Exception:
        return ""


def detect_previous_tag(tag: str) -> str:
    raw = run_git(["tag", "--sort=-v:refname"])
    if not raw:
        return ""
    tags = [line.strip() for line in raw.splitlines() if line.strip()]
    if tag in tags:
        idx = tags.index(tag)
        if idx + 1 < len(tags):
            return tags[idx + 1]
    else:
        for candidate in tags:
            if candidate != tag:
                return candidate
    return ""


def extract_changelog_section(changelog_path: Path, tag: str) -> str:
    if not changelog_path.is_file():
        return ""
    version = tag[1:] if tag.startswith("v") else tag
    text = changelog_path.read_text(encoding="utf-8")
    pattern = re.compile(
        rf"^##\s+\[{re.escape(version)}\][^\n]*\n(.*?)(?=^##\s+\[|\Z)",
        re.MULTILINE | re.DOTALL,
    )
    match = pattern.search(text)
    if not match:
        return ""
    return match.group(1).strip()


def extract_git_log(prev_tag: str, tag: str) -> str:
    rev_range = f"{prev_tag}..{tag}" if prev_tag else tag
    out = run_git(["log", rev_range, "--no-merges", "--pretty=format:- %s (`%h`)"])
    if out:
        return out
    return run_git(["log", "-n", "15", "--no-merges", "--pretty=format:- %s (`%h`)"])


def build_release_notes(tag: str, changelog_path: Path, repo: str, prev_tag: str) -> str:
    resolved_prev = prev_tag if prev_tag != "" else detect_previous_tag(tag)
    body = extract_changelog_section(changelog_path, tag)
    if not body:
        commits = extract_git_log(resolved_prev, tag)
        body = f"### Commits\n{commits}" if commits else f"- Release {tag}"

    parts = [
        "## What's Changed / 更新内容",
        "",
        body,
        "",
        "## Quick Install / 快速安装",
        "",
        f"- **EN**: Download `FocusBrake-{tag}.zip` below (optionally verify via `SHA256SUMS.txt`), extract to a permanent folder, open `chrome://extensions/` or `edge://extensions/`, enable **Developer mode**, and click **Load unpacked**.",
        f"- **中文**：下载下方 `FocusBrake-{tag}.zip`（可用 `SHA256SUMS.txt` 校验完整性），解压到本地固定目录后打开 `chrome://extensions/` 或 `edge://extensions/`，开启右上角 **开发者模式** 并点击 **加载已解压的扩展程序**（已有版本直接点卡片刷新按钮即可更新）。",
    ]

    if resolved_prev:
        parts.extend(
            [
                "",
                f"**Full Changelog**: https://github.com/{repo}/compare/{resolved_prev}...{tag}",
            ]
        )

    return "\n".join(parts).strip() + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate FocusBrake GitHub Release notes.")
    parser.add_argument("--tag", required=True, help="Release git tag, e.g. v2.4.0")
    parser.add_argument("--changelog", default=str(ROOT / "CHANGELOG.md"), help="Path to CHANGELOG.md")
    parser.add_argument("--repo", default="linr11515/FocusBrake", help="GitHub owner/repo slug")
    parser.add_argument("--prev-tag", default="", help="Optional previous tag override")
    parser.add_argument("--out", default="", help="Optional output markdown file path")
    args = parser.parse_args()

    notes = build_release_notes(
        tag=args.tag.strip(),
        changelog_path=Path(args.changelog).resolve(),
        repo=args.repo.strip(),
        prev_tag=args.prev_tag.strip(),
    )

    if args.out:
        out_path = Path(args.out).resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(notes, encoding="utf-8")
        print(f"Wrote release notes for {args.tag} -> {out_path}")
    else:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8")
        sys.stdout.write(notes)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
