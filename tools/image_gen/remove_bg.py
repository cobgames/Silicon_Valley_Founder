#!/usr/bin/env python3
import argparse
import glob
from pathlib import Path
from typing import Iterable, List

from PIL import Image
from transparent_background import Remover


SUPPORTED_EXT = {".png", ".jpg", ".jpeg", ".webp"}


def iter_inputs(raw_inputs: List[str]) -> Iterable[Path]:
    for raw in raw_inputs:
        matches = glob.glob(raw)
        if matches:
            for match in matches:
                path = Path(match)
                if path.is_dir():
                    for child in sorted(path.iterdir()):
                        if child.suffix.lower() in SUPPORTED_EXT:
                            yield child
                elif path.suffix.lower() in SUPPORTED_EXT:
                    yield path
            continue
        path = Path(raw)
        if path.is_dir():
            for child in sorted(path.iterdir()):
                if child.suffix.lower() in SUPPORTED_EXT:
                    yield child
        elif path.suffix.lower() in SUPPORTED_EXT:
            yield path


def build_output_path(input_path: Path, out_dir: Path, suffix: str) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    return out_dir / f"{input_path.stem}{suffix}.png"


def main() -> int:
    parser = argparse.ArgumentParser(description="Remove background using transparent-background.")
    parser.add_argument("--input", nargs="+", required=True, help="Input file(s), directory, or glob.")
    parser.add_argument("--out-dir", default="", help="Output directory. Default: same as input.")
    parser.add_argument("--suffix", default="_cutout", help="Output filename suffix.")
    parser.add_argument("--mode", default="base", choices=["base", "fast"], help="Model mode.")
    args = parser.parse_args()

    inputs = list(iter_inputs(args.input))
    if not inputs:
        print("No valid input images found.")
        return 1

    remover = Remover(mode=args.mode)
    out_dir = Path(args.out_dir) if args.out_dir else None

    for path in inputs:
        img = Image.open(path).convert("RGB")
        out = remover.process(img)
        target_dir = out_dir or path.parent
        out_path = build_output_path(path, target_dir, args.suffix)
        out.save(out_path)
        print(f"Saved: {out_path}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
