import argparse
import hashlib
import json
import os
import zipfile


RUNTIME_FILES = [
    "manifest.json",
    "background.js",
    "content.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "options.html",
    "options.css",
    "options.js",
    "blocked.html",
    "blocked.css",
    "blocked.js",
    "LICENSE",
]

RUNTIME_DIRS = [
    "_locales",
    "adapters",
    "icons",
    "locales",
    "shared",
]


def collect_runtime_paths(root_dir: str) -> list[str]:
    paths: list[str] = []
    for rel in RUNTIME_FILES:
        abs_p = os.path.join(root_dir, rel)
        if not os.path.isfile(abs_p):
            raise FileNotFoundError(f"Missing required runtime file: {rel}")
        paths.append(rel)

    for folder in RUNTIME_DIRS:
        abs_dir = os.path.join(root_dir, folder)
        if not os.path.isdir(abs_dir):
            raise FileNotFoundError(f"Missing required runtime dir: {folder}")
        for dirpath, _dirnames, filenames in os.walk(abs_dir):
            for fname in sorted(filenames):
                if fname.startswith("."):
                    continue
                abs_f = os.path.join(dirpath, fname)
                rel_f = os.path.relpath(abs_f, root_dir).replace("\\", "/")
                paths.append(rel_f)

    return sorted(set(paths))


def main() -> None:
    parser = argparse.ArgumentParser(description="Package clean FocusBrake runtime zip")
    parser.add_argument("--out", default="dist", help="Output directory")
    args = parser.parse_args()

    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    with open(os.path.join(root_dir, "manifest.json"), "r", encoding="utf-8") as f:
        manifest = json.load(f)
    version = manifest["version"]

    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)

    zip_name = f"FocusBrake-v{version}.zip"
    zip_path = os.path.join(out_dir, zip_name)

    files = collect_runtime_paths(root_dir)
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in files:
            zf.write(os.path.join(root_dir, rel), arcname=rel)

    h = hashlib.sha256()
    with open(zip_path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    digest = h.hexdigest()

    sums_path = os.path.join(out_dir, "SHA256SUMS.txt")
    with open(sums_path, "w", encoding="utf-8") as f:
        f.write(f"{digest}  {zip_name}\n")

    print(f"Packaged {len(files)} runtime files -> {zip_path} ({os.path.getsize(zip_path)} bytes)")
    print(f"SHA256: {digest}")


if __name__ == "__main__":
    main()
