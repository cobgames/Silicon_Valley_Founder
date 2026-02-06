#!/usr/bin/env python3
import argparse
import json
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

from google import genai
from google.genai import types
from PIL import Image
from io import BytesIO
import tempfile


def normalize_image_config_keys(raw_config: Dict[str, Any]) -> Dict[str, Any]:
    mapped = dict(raw_config or {})
    aliases = {
        "numberOfImages": "number_of_images",
        "aspectRatio": "aspect_ratio",
        "imageSize": "image_size",
        "personGeneration": "person_generation",
        "safetyFilterLevel": "safety_filter_level",
        "outputMimeType": "output_mime_type",
        "outputCompressionQuality": "output_compression_quality",
        "negativePrompt": "negative_prompt",
    }
    for from_key, to_key in aliases.items():
        if from_key in mapped and to_key not in mapped:
            mapped[to_key] = mapped[from_key]
        mapped.pop(from_key, None)
    return mapped


def read_json(path: Path) -> Dict[str, Any]:
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def write_json(path: Path, payload: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")


def load_image_bytes(image_obj: Any) -> Optional[bytes]:
    if image_obj is None:
        return None
    if hasattr(image_obj, "image") and image_obj.image is not image_obj:
        nested = load_image_bytes(image_obj.image)
        if nested:
            return nested
    if isinstance(image_obj, Image.Image):
        buffer = BytesIO()
        image_obj.save(buffer, "PNG")
        return buffer.getvalue()
    if hasattr(image_obj, "save"):
        buffer = BytesIO()
        try:
            image_obj.save(buffer)
            return buffer.getvalue()
        except TypeError:
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
                tmp_path = Path(tmp.name)
            try:
                image_obj.save(str(tmp_path))
                data = tmp_path.read_bytes()
            finally:
                tmp_path.unlink(missing_ok=True)
            return data
    if isinstance(image_obj, (bytes, bytearray)):
        return bytes(image_obj)
    for attr in ("image_bytes", "bytes", "data", "raw_bytes"):
        if hasattr(image_obj, attr):
            value = getattr(image_obj, attr)
            if isinstance(value, (bytes, bytearray)):
                return bytes(value)
    return None


def get_config_class():
    return getattr(types, "GenerateImagesConfig", None) or getattr(types, "GenerateImageConfig", None)


def get_generate_fn(client):
    return getattr(client.models, "generate_images", None) or getattr(client.models, "generate_image", None)


def ensure_generated_list(response):
    generated_list = getattr(response, "generated_images", None)
    if generated_list is None and hasattr(response, "generated_image"):
        generated_list = [response.generated_image]
    if generated_list is None and hasattr(response, "images"):
        generated_list = response.images
    return generated_list or []


def generate_images(prompt: str, image_config: Dict[str, Any], model: str, api_key: str):
    config_cls = get_config_class()
    if config_cls is None:
        raise RuntimeError("GenerateImageConfig not found. Upgrade google-genai.")

    client = genai.Client(api_key=api_key)
    gen_config = config_cls(**image_config)
    generate_fn = get_generate_fn(client)
    if generate_fn is None:
        raise RuntimeError("generate_image(s) not found. Upgrade google-genai.")

    response = generate_fn(model=model, prompt=prompt, config=gen_config)
    images: List[bytes] = []
    for generated_image in ensure_generated_list(response):
        img_bytes = load_image_bytes(generated_image)
        if img_bytes:
            images.append(img_bytes)
    return images, response


def save_outputs(images: List[bytes], output_dir: Path, out_prefix: str):
    output_dir.mkdir(parents=True, exist_ok=True)
    ts = time.strftime("%Y%m%d_%H%M%S")
    files: List[str] = []
    for i, raw in enumerate(images, start=1):
        filename = f"{out_prefix}_{ts}_{i}.png"
        path = output_dir / filename
        path.write_bytes(raw)
        files.append(str(path))
    return ts, files


def build_base_config(config: Dict[str, Any], overrides: Dict[str, Any], args) -> Dict[str, Any]:
    image_config = normalize_image_config_keys(config.get("default_image_config", {}))
    image_config.update(overrides)
    if args.num:
        image_config["number_of_images"] = args.num
    if args.seed is not None:
        image_config["seed"] = args.seed
    if args.mime:
        image_config["output_mime_type"] = args.mime
    if args.negative:
        image_config["negative_prompt"] = args.negative
    return image_config


def main() -> int:
    parser = argparse.ArgumentParser(description="Business-level image generation tools.")
    subparsers = parser.add_subparsers(dest="command", required=True)

    base = argparse.ArgumentParser(add_help=False)
    base.add_argument("--prompt", required=True, help="Text prompt.")
    base.add_argument("--model", default="", help="Model override.")
    base.add_argument("--num", type=int, default=0, help="Number of images.")
    base.add_argument("--seed", type=int, default=None, help="Random seed.")
    base.add_argument("--mime", default="", help="Output mime type.")
    base.add_argument("--negative", default="", help="Negative prompt.")
    base.add_argument("--out-dir", default="", help="Output directory override.")
    base.add_argument("--out-prefix", default="", help="Output filename prefix.")
    base.add_argument("--config", default="tools/image_gen/config.json", help="Config path.")

    subparsers.add_parser("role-avatar", parents=[base], help="Generate role avatar.")
    subparsers.add_parser("role-background", parents=[base], help="Generate role background.")

    args = parser.parse_args()
    config_path = Path(args.config)
    config = read_json(config_path)

    api_key = os.environ.get("GEMINI_API_KEY") or config.get("api_key")
    if not api_key:
        print("Missing GEMINI_API_KEY. Set env or add api_key in config.json.")
        return 1

    model = args.model or config.get("model", "imagen-4.0-generate-001")
    base_output_dir = Path(args.out_dir or config.get("output_dir", "tools/image_gen/outputs"))

    if args.command == "role-avatar":
        overrides = {
            "aspect_ratio": "3:4",
            "person_generation": "ALLOW_ALL",
            "safety_filter_level": "BLOCK_LOW_AND_ABOVE"
        }
        out_prefix = args.out_prefix or "role_avatar"
        output_dir = base_output_dir / "avatars"
    else:
        overrides = {
            "aspect_ratio": "9:16",
            "person_generation": "ALLOW_ALL",
            "safety_filter_level": "BLOCK_LOW_AND_ABOVE"
        }
        out_prefix = args.out_prefix or "role_background"
        output_dir = base_output_dir / "backgrounds"

    image_config = build_base_config(config, overrides, args)
    try:
        images, _response = generate_images(args.prompt, image_config, model, api_key)
    except RuntimeError as exc:
        print(str(exc))
        return 2

    if not images:
        print("No image data found in response.")
        return 3

    ts, files = save_outputs(images, output_dir, out_prefix)
    run_meta = {
        "tool": args.command,
        "model": model,
        "prompt": args.prompt,
        "negative_prompt": args.negative,
        "image_config": image_config,
        "outputs": files,
        "timestamp": ts
    }
    write_json(output_dir / f"{out_prefix}_{ts}_run.json", run_meta)

    print(f"Saved {len(files)} image(s) to {output_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
