from __future__ import annotations

import argparse
import os
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageOps


@dataclass(frozen=True)
class Profile:
    max_side: int
    quality: int


def _pick_profile(path: Path) -> Profile:
    name = path.name.lower()

    # Hero / album usually don't need full camera resolution on web.
    if name.startswith("album"):
        return Profile(max_side=1600, quality=75)
    if name in {"main.jpg", "wedding-inovation.jpg"}:
        return Profile(max_side=1800, quality=75)
    if name in {"bride.jpg", "broom.jpg"}:
        return Profile(max_side=1200, quality=78)
    if name in {"qr.jpg"}:
        # keep QR sharp; just strip metadata + moderate quality
        return Profile(max_side=1200, quality=85)

    return Profile(max_side=1600, quality=75)


def _fmt_bytes(n: int) -> str:
    units = ["B", "KB", "MB", "GB"]
    v = float(n)
    for u in units:
        if v < 1024 or u == units[-1]:
            if u == "B":
                return f"{int(v)} {u}"
            return f"{v:.2f} {u}"
        v /= 1024
    return f"{n} B"


def optimize_jpeg_inplace(path: Path, profile: Profile) -> tuple[int, int]:
    before = path.stat().st_size

    with Image.open(path) as im0:
        im = ImageOps.exif_transpose(im0)
        if im.mode not in ("RGB", "L"):
            im = im.convert("RGB")

        w, h = im.size
        max_side = max(w, h)
        if max_side > profile.max_side:
            scale = profile.max_side / max_side
            new_size = (max(1, round(w * scale)), max(1, round(h * scale)))
            im = im.resize(new_size, Image.Resampling.LANCZOS)

        # Re-encode with reasonable web settings
        im.save(
            path,
            format="JPEG",
            quality=profile.quality,
            optimize=True,
            progressive=True,
            subsampling=2,
        )

    after = path.stat().st_size
    return before, after


def main() -> int:
    parser = argparse.ArgumentParser(description="Optimize JPG images for web (in-place).")
    parser.add_argument(
        "--dir",
        default=".",
        help="Target directory (default: current).",
    )
    parser.add_argument(
        "--glob",
        default="*.jpg",
        help="Glob pattern (default: *.jpg).",
    )
    args = parser.parse_args()

    target_dir = Path(args.dir).resolve()
    if not target_dir.exists():
        raise SystemExit(f"Directory not found: {target_dir}")

    paths = sorted(target_dir.glob(args.glob))
    if not paths:
        print(f"No files matched {args.glob} in {target_dir}")
        return 0

    total_before = 0
    total_after = 0

    print(f"Optimizing {len(paths)} file(s) in {target_dir} ...")
    for p in paths:
        if not p.is_file():
            continue
        prof = _pick_profile(p)
        try:
            before, after = optimize_jpeg_inplace(p, prof)
        except Exception as e:
            print(f"- {p.name}: FAILED ({e})")
            continue

        total_before += before
        total_after += after
        delta = before - after
        pct = (delta / before * 100.0) if before else 0.0
        print(
            f"- {p.name}: {_fmt_bytes(before)} -> {_fmt_bytes(after)} "
            f"(-{_fmt_bytes(delta)}, {pct:.1f}%) "
            f"[max_side={prof.max_side}, q={prof.quality}]"
        )

    saved = total_before - total_after
    pct_total = (saved / total_before * 100.0) if total_before else 0.0
    print(
        "\nTotal: "
        f"{_fmt_bytes(total_before)} -> {_fmt_bytes(total_after)} "
        f"(-{_fmt_bytes(saved)}, {pct_total:.1f}%)"
    )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

