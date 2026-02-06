#!/usr/bin/env python3
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from PIL import Image


IMAGE_EXTENSIONS = (".png", ".webp", ".jpg", ".jpeg")
PROMPT_KEYS = ("avatar_prompt", "portrait_prompt", "background_prompt")
VERSION_KEY = "prompt_versions"


def load_json(path: Path) -> Dict:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def parse_size(text: str) -> Tuple[int, int]:
    parts = [part.strip() for part in str(text).split("x", 1)]
    if len(parts) != 2:
        raise ValueError(f"Invalid size format: {text}")
    width = int(parts[0])
    height = int(parts[1])
    if width <= 0 or height <= 0:
        raise ValueError(f"Size must be positive: {text}")
    return width, height


def build_candidates(asset_dir: Path, role_id: str) -> List[Path]:
    candidates: List[Path] = []
    for ext in IMAGE_EXTENSIONS:
        candidates.append(asset_dir / f"{role_id}{ext}")
        if not role_id.startswith("role_"):
            candidates.append(asset_dir / f"role_{role_id}{ext}")
    return candidates


def pick_existing(candidates: List[Path]) -> Optional[Path]:
    for candidate in candidates:
        if candidate.exists():
            return candidate
    return None


def image_meta(path: Path) -> Dict:
    with Image.open(path) as image:
        return {
            "width": int(image.width),
            "height": int(image.height),
            "mode": image.mode,
            "format": image.format,
        }


def aspect_ratio_ok(width: int, height: int, expected: Tuple[int, int]) -> bool:
    exp_w, exp_h = expected
    return width * exp_h == height * exp_w


def contains_phrase(text: str, phrases: List[str]) -> bool:
    lowered = text.lower()
    return any(phrase in lowered for phrase in phrases)


def prompt_hash(prompt: str) -> str:
    digest = hashlib.sha256(prompt.encode("utf-8")).hexdigest()
    return f"sha256:{digest[:16]}"


def audit_role(
    role: Dict,
    project_id: str,
    assets_root: Path,
    portrait_size: Tuple[int, int],
    background_size: Tuple[int, int],
) -> Dict:
    role_id = role.get("id", "")
    portrait_dir = assets_root / project_id / "portraits"
    background_dir = assets_root / project_id / "backgrounds"

    prompt_data = {}
    missing_prompt_keys = []
    for key in PROMPT_KEYS:
        value = str(role.get(key, "")).strip()
        prompt_data[key] = value
        if not value:
            missing_prompt_keys.append(key)

    versions_raw = role.get(VERSION_KEY)
    if not isinstance(versions_raw, dict):
        versions_raw = {}

    prompt_version_checks = {}
    missing_version_keys = []
    version_hash_mismatches = []
    for key in PROMPT_KEYS:
        prompt_value = prompt_data[key]
        meta = versions_raw.get(key)
        if not prompt_value:
            prompt_version_checks[key] = {
                "present": False,
                "version_ok": False,
                "date_ok": False,
                "hash_ok": False,
            }
            continue

        if not isinstance(meta, dict):
            missing_version_keys.append(key)
            prompt_version_checks[key] = {
                "present": False,
                "version_ok": False,
                "date_ok": False,
                "hash_ok": False,
            }
            continue

        version_value = meta.get("version")
        date_value = str(meta.get("last_updated", "")).strip()
        hash_value = str(meta.get("hash", "")).strip()
        expected_hash = prompt_hash(prompt_value)
        version_ok = isinstance(version_value, int) and version_value >= 1
        date_ok = bool(date_value)
        hash_ok = hash_value == expected_hash
        if not hash_ok:
            version_hash_mismatches.append(key)
        prompt_version_checks[key] = {
            "present": True,
            "version_ok": version_ok,
            "date_ok": date_ok,
            "hash_ok": hash_ok,
            "version": version_value,
            "last_updated": date_value,
            "hash": hash_value,
            "expected_hash": expected_hash,
        }

    portrait_anchor_ok = contains_phrase(
        prompt_data["portrait_prompt"],
        ["same character identity", "same identity", "consistent character identity"],
    )
    avatar_anchor_ok = contains_phrase(
        prompt_data["avatar_prompt"],
        ["same character identity", "same identity", "consistent character identity"],
    )
    background_no_people_ok = contains_phrase(
        prompt_data["background_prompt"],
        ["no people", "no person", "without people", "不要人物", "无人"],
    )

    portrait_candidates = build_candidates(portrait_dir, role_id)
    background_candidates = build_candidates(background_dir, role_id)
    portrait_file = pick_existing(portrait_candidates)
    background_file = pick_existing(background_candidates)

    portrait_info = {
        "exists": bool(portrait_file),
        "expected_size": {"width": portrait_size[0], "height": portrait_size[1]},
        "path": str(portrait_file) if portrait_file else None,
        "meta": None,
        "size_exact_ok": False,
        "aspect_ratio_ok": False,
    }
    if portrait_file:
        meta = image_meta(portrait_file)
        portrait_info["meta"] = meta
        portrait_info["size_exact_ok"] = (
            meta["width"] == portrait_size[0] and meta["height"] == portrait_size[1]
        )
        portrait_info["aspect_ratio_ok"] = aspect_ratio_ok(
            meta["width"], meta["height"], portrait_size
        )

    background_info = {
        "exists": bool(background_file),
        "expected_size": {"width": background_size[0], "height": background_size[1]},
        "path": str(background_file) if background_file else None,
        "meta": None,
        "size_exact_ok": False,
        "aspect_ratio_ok": False,
    }
    if background_file:
        meta = image_meta(background_file)
        background_info["meta"] = meta
        background_info["size_exact_ok"] = (
            meta["width"] == background_size[0] and meta["height"] == background_size[1]
        )
        background_info["aspect_ratio_ok"] = aspect_ratio_ok(
            meta["width"], meta["height"], background_size
        )

    prompt_ok = not missing_prompt_keys
    version_meta_ok = (
        not missing_version_keys
        and not version_hash_mismatches
        and all(
            prompt_version_checks[key]["version_ok"] and prompt_version_checks[key]["date_ok"]
            for key in PROMPT_KEYS
            if prompt_data[key]
        )
    )
    asset_ready = (
        portrait_info["exists"]
        and background_info["exists"]
        and portrait_info["aspect_ratio_ok"]
        and background_info["aspect_ratio_ok"]
    )
    strict_ready = (
        prompt_ok
        and version_meta_ok
        and asset_ready
        and portrait_info["size_exact_ok"]
        and background_info["size_exact_ok"]
    )

    warnings = []
    if not prompt_ok:
        warnings.append(f"missing prompts: {', '.join(missing_prompt_keys)}")
    if missing_version_keys:
        warnings.append(f"missing prompt_versions: {', '.join(missing_version_keys)}")
    if version_hash_mismatches:
        warnings.append(f"prompt version hash mismatch: {', '.join(version_hash_mismatches)}")
    if prompt_ok and not avatar_anchor_ok:
        warnings.append("avatar_prompt missing identity-anchor phrase")
    if prompt_ok and not portrait_anchor_ok:
        warnings.append("portrait_prompt missing identity-anchor phrase")
    if prompt_ok and not background_no_people_ok:
        warnings.append("background_prompt missing no-people constraint")
    if portrait_info["exists"] and not portrait_info["size_exact_ok"]:
        warnings.append("portrait size not exact match")
    if portrait_info["exists"] and not portrait_info["aspect_ratio_ok"]:
        warnings.append("portrait aspect ratio mismatch")
    if background_info["exists"] and not background_info["size_exact_ok"]:
        warnings.append("background size not exact match")
    if background_info["exists"] and not background_info["aspect_ratio_ok"]:
        warnings.append("background aspect ratio mismatch")
    if not portrait_info["exists"]:
        warnings.append("portrait missing")
    if not background_info["exists"]:
        warnings.append("background missing")

    return {
        "role_id": role_id,
        "name": role.get("name"),
        "prompt_checks": {
            "all_present": prompt_ok,
            "missing_keys": missing_prompt_keys,
            "avatar_identity_anchor_ok": avatar_anchor_ok,
            "portrait_identity_anchor_ok": portrait_anchor_ok,
            "background_no_people_ok": background_no_people_ok,
            "version_meta_ok": version_meta_ok,
            "missing_version_keys": missing_version_keys,
            "version_hash_mismatches": version_hash_mismatches,
            "version_details": prompt_version_checks,
        },
        "prompts": prompt_data,
        "prompt_versions": versions_raw,
        "assets": {
            "portrait": portrait_info,
            "background": background_info,
        },
        "status": {
            "asset_ready": asset_ready,
            "strict_ready": strict_ready,
        },
        "warnings": warnings,
    }


def build_report(
    content_root: Path,
    assets_root: Path,
    portrait_size: Tuple[int, int],
    background_size: Tuple[int, int],
) -> Dict:
    bundles = sorted(content_root.glob("*/bundles/*/bundle.json"))
    projects = []
    summary = {
        "projects": 0,
        "bundles": 0,
        "roles_total": 0,
        "prompt_all_present": 0,
        "prompt_version_ok": 0,
        "asset_ready": 0,
        "strict_ready": 0,
        "portrait_exists": 0,
        "background_exists": 0,
    }

    for bundle_path in bundles:
        bundle = load_json(bundle_path)
        project_id = bundle_path.parents[2].name
        bundle_id = bundle_path.parents[0].name
        role_entries = []

        for role in bundle.get("roles", []):
            if not role.get("id"):
                continue
            result = audit_role(
                role=role,
                project_id=project_id,
                assets_root=assets_root,
                portrait_size=portrait_size,
                background_size=background_size,
            )
            role_entries.append(result)

            summary["roles_total"] += 1
            if result["prompt_checks"]["all_present"]:
                summary["prompt_all_present"] += 1
            if result["prompt_checks"]["version_meta_ok"]:
                summary["prompt_version_ok"] += 1
            if result["status"]["asset_ready"]:
                summary["asset_ready"] += 1
            if result["status"]["strict_ready"]:
                summary["strict_ready"] += 1
            if result["assets"]["portrait"]["exists"]:
                summary["portrait_exists"] += 1
            if result["assets"]["background"]["exists"]:
                summary["background_exists"] += 1

        projects.append(
            {
                "project_id": project_id,
                "bundle_id": bundle_id,
                "bundle_path": str(bundle_path),
                "roles": role_entries,
            }
        )

    summary["bundles"] = len(bundles)
    summary["projects"] = len({item["project_id"] for item in projects})

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "content_root": str(content_root),
        "assets_root": str(assets_root),
        "constraints": {
            "portrait_size": {"width": portrait_size[0], "height": portrait_size[1]},
            "background_size": {"width": background_size[0], "height": background_size[1]},
        },
        "summary": summary,
        "projects": projects,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Audit role prompts and generated assets against production constraints."
    )
    parser.add_argument("--content-root", default="content/pgc", help="Path to content root.")
    parser.add_argument("--assets-root", default="Assets/roles", help="Path to role assets root.")
    parser.add_argument(
        "--portrait-size",
        default="900x1200",
        help="Required portrait size, e.g. 900x1200.",
    )
    parser.add_argument(
        "--background-size",
        default="1080x1920",
        help="Required background size, e.g. 1080x1920.",
    )
    parser.add_argument(
        "--output",
        default="tools/image_gen/manifests/asset-audit.json",
        help="Output report path.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit with code 1 if strict_ready is not equal to roles_total.",
    )
    args = parser.parse_args()

    portrait_size = parse_size(args.portrait_size)
    background_size = parse_size(args.background_size)

    report = build_report(
        content_root=Path(args.content_root),
        assets_root=Path(args.assets_root),
        portrait_size=portrait_size,
        background_size=background_size,
    )

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
        f.write("\n")

    summary = report["summary"]
    print(f"Wrote audit report: {output_path}")
    print(f"Summary: {summary}")

    if args.strict and summary["strict_ready"] != summary["roles_total"]:
        print("Strict audit failed: not all roles reached strict_ready.")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
