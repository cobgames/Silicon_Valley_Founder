#!/usr/bin/env python3
import argparse
import json
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional


IMAGE_EXTENSIONS = (".png", ".webp", ".jpg", ".jpeg")


@dataclass
class AssetProbe:
    expected: List[str]
    file: Optional[str]
    status: str


def find_file(asset_dir: Path, role_id: str) -> AssetProbe:
    candidates: List[Path] = []
    seen = set()
    for ext in IMAGE_EXTENSIONS:
        file_names = [f"{role_id}{ext}"]
        if not role_id.startswith("role_"):
            file_names.append(f"role_{role_id}{ext}")
        for file_name in file_names:
            candidate = asset_dir / file_name
            if str(candidate) in seen:
                continue
            seen.add(str(candidate))
            candidates.append(candidate)

    for candidate in candidates:
        if candidate.exists():
            return AssetProbe(
                expected=[str(path) for path in candidates],
                file=str(candidate),
                status="exists",
            )

    return AssetProbe(
        expected=[str(path) for path in candidates],
        file=None,
        status="missing",
    )


def load_json(path: Path) -> Dict:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def role_status(portrait: AssetProbe, background: AssetProbe) -> str:
    if portrait.status == "exists" and background.status == "exists":
        return "ready"
    if portrait.status == "exists" or background.status == "exists":
        return "partial"
    return "pending"


def build_manifest(content_root: Path, assets_root: Path) -> Dict:
    bundles = sorted(content_root.glob("*/bundles/*/bundle.json"))
    projects = []
    summary = {
        "projects": 0,
        "bundles": 0,
        "roles": 0,
        "ready": 0,
        "partial": 0,
        "pending": 0,
    }

    for bundle_path in bundles:
        bundle = load_json(bundle_path)
        project_id = bundle_path.parents[2].name
        bundle_id = bundle_path.parents[0].name
        roles = []

        portrait_dir = assets_root / project_id / "portraits"
        background_dir = assets_root / project_id / "backgrounds"

        for role in bundle.get("roles", []):
            role_id = role.get("id")
            if not role_id:
                continue

            portrait = find_file(portrait_dir, role_id)
            background = find_file(background_dir, role_id)
            status = role_status(portrait, background)

            summary["roles"] += 1
            summary[status] += 1

            roles.append(
                {
                    "role_id": role_id,
                    "name": role.get("name"),
                    "status": status,
                    "prompts": {
                        "avatar_prompt": role.get("avatar_prompt"),
                        "portrait_prompt": role.get("portrait_prompt"),
                        "background_prompt": role.get("background_prompt"),
                    },
                    "prompt_versions": role.get("prompt_versions", {}),
                    "assets": {
                        "portrait": {
                            "status": portrait.status,
                            "file": portrait.file,
                            "expected": portrait.expected,
                        },
                        "background": {
                            "status": background.status,
                            "file": background.file,
                            "expected": background.expected,
                        },
                    },
                }
            )

        projects.append(
            {
                "project_id": project_id,
                "bundle_id": bundle_id,
                "bundle_path": str(bundle_path),
                "roles": roles,
            }
        )

    summary["bundles"] = len(bundles)
    summary["projects"] = len({item["project_id"] for item in projects})

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "content_root": str(content_root),
        "assets_root": str(assets_root),
        "summary": summary,
        "projects": projects,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Build role asset manifest from bundle and asset directories.")
    parser.add_argument("--content-root", default="content/pgc", help="Path to content root.")
    parser.add_argument("--assets-root", default="Assets/roles", help="Path to role assets root.")
    parser.add_argument(
        "--output",
        default="tools/image_gen/manifests/asset-manifest.json",
        help="Output manifest file path.",
    )
    args = parser.parse_args()

    content_root = Path(args.content_root)
    assets_root = Path(args.assets_root)
    output_path = Path(args.output)

    manifest = build_manifest(content_root, assets_root)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"Wrote manifest: {output_path}")
    print(f"Summary: {manifest['summary']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
