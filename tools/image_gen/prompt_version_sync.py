#!/usr/bin/env python3
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Tuple


PROMPT_KEYS = ("avatar_prompt", "portrait_prompt", "background_prompt")
VERSION_KEY = "prompt_versions"


def load_json(path: Path) -> Dict:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def dump_json(path: Path, data: Dict) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def prompt_hash(prompt: str) -> str:
    digest = hashlib.sha256(prompt.encode("utf-8")).hexdigest()
    return f"sha256:{digest[:16]}"


def normalize_date(input_date: str) -> str:
    if not input_date:
        return datetime.now(timezone.utc).date().isoformat()
    return str(input_date)


def sync_role_prompt_versions(role: Dict, update_date: str) -> Tuple[bool, Dict[str, int]]:
    changed = False
    stats = {"initialized": 0, "incremented": 0, "unchanged": 0, "removed": 0}

    versions = role.get(VERSION_KEY)
    if not isinstance(versions, dict):
        versions = {}
        role[VERSION_KEY] = versions
        changed = True

    for key in PROMPT_KEYS:
        prompt_value = str(role.get(key, "")).strip()
        existing_meta = versions.get(key)

        if not prompt_value:
            if key in versions:
                del versions[key]
                changed = True
                stats["removed"] += 1
            continue

        new_hash = prompt_hash(prompt_value)
        if not isinstance(existing_meta, dict):
            versions[key] = {
                "version": 1,
                "last_updated": update_date,
                "hash": new_hash,
            }
            changed = True
            stats["initialized"] += 1
            continue

        old_hash = str(existing_meta.get("hash", "")).strip()
        old_version = int(existing_meta.get("version", 1) or 1)
        old_date = str(existing_meta.get("last_updated", "")).strip() or update_date

        if old_hash == new_hash:
            normalized = {
                "version": max(old_version, 1),
                "last_updated": old_date,
                "hash": old_hash,
            }
            if existing_meta != normalized:
                versions[key] = normalized
                changed = True
            stats["unchanged"] += 1
            continue

        versions[key] = {
            "version": max(old_version, 1) + 1,
            "last_updated": update_date,
            "hash": new_hash,
        }
        changed = True
        stats["incremented"] += 1

    if isinstance(role.get(VERSION_KEY), dict) and not role[VERSION_KEY]:
        del role[VERSION_KEY]
        changed = True

    return changed, stats


def sync_bundle(bundle_path: Path, update_date: str) -> Dict[str, int]:
    bundle = load_json(bundle_path)
    roles = bundle.get("roles", [])

    bundle_changed = False
    summary = {"roles": 0, "changed_roles": 0, "initialized": 0, "incremented": 0, "unchanged": 0, "removed": 0}

    for role in roles:
        if not isinstance(role, dict) or not role.get("id"):
            continue
        summary["roles"] += 1
        changed, stats = sync_role_prompt_versions(role, update_date)
        if changed:
            bundle_changed = True
            summary["changed_roles"] += 1
        for key in ("initialized", "incremented", "unchanged", "removed"):
            summary[key] += stats[key]

    if bundle_changed:
        dump_json(bundle_path, bundle)
    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync prompt version metadata for all role prompts in bundle.json files.")
    parser.add_argument("--content-root", default="content/pgc", help="Path to content root.")
    parser.add_argument("--date", default="", help="Override last_updated date (YYYY-MM-DD).")
    parser.add_argument(
        "--bundle",
        action="append",
        default=[],
        help="Optional bundle path(s). Repeatable. If omitted, scan content root.",
    )
    parser.add_argument("--dry-run", action="store_true", help="Only report changes; do not write files.")
    args = parser.parse_args()

    update_date = normalize_date(args.date)
    if args.bundle:
        bundle_paths = [Path(path) for path in args.bundle]
    else:
        bundle_paths = sorted(Path(args.content_root).glob("*/bundles/*/bundle.json"))

    total = {"bundles": 0, "roles": 0, "changed_roles": 0, "initialized": 0, "incremented": 0, "unchanged": 0, "removed": 0}

    for bundle_path in bundle_paths:
        if not bundle_path.exists():
            print(f"Skip missing bundle: {bundle_path}")
            continue

        if args.dry_run:
            # Dry-run with in-memory copy, no write.
            bundle = load_json(bundle_path)
            roles = bundle.get("roles", [])
            summary = {"roles": 0, "changed_roles": 0, "initialized": 0, "incremented": 0, "unchanged": 0, "removed": 0}
            for role in roles:
                if not isinstance(role, dict) or not role.get("id"):
                    continue
                summary["roles"] += 1
                changed, stats = sync_role_prompt_versions(role, update_date)
                if changed:
                    summary["changed_roles"] += 1
                for key in ("initialized", "incremented", "unchanged", "removed"):
                    summary[key] += stats[key]
        else:
            summary = sync_bundle(bundle_path, update_date)

        total["bundles"] += 1
        for key in ("roles", "changed_roles", "initialized", "incremented", "unchanged", "removed"):
            total[key] += summary[key]

        print(f"[bundle] {bundle_path}")
        print(f"  roles={summary['roles']} changed_roles={summary['changed_roles']} initialized={summary['initialized']} incremented={summary['incremented']} unchanged={summary['unchanged']} removed={summary['removed']}")

    print("Summary:")
    print(total)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
