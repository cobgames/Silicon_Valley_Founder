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
            try:
                temp_path = Path("tools/image_gen/outputs/_temp_image.png")
                temp_path.parent.mkdir(parents=True, exist_ok=True)
                image_obj.save(str(temp_path))
                return temp_path.read_bytes()
            except Exception:
                return None
    if isinstance(image_obj, (bytes, bytearray)):
        return bytes(image_obj)
    for attr in ("image_bytes", "bytes", "data", "raw_bytes"):
        if hasattr(image_obj, attr):
            value = getattr(image_obj, attr)
            if isinstance(value, (bytes, bytearray)):
                return bytes(value)
    if hasattr(image_obj, "image_bytes"):
        return image_obj.image_bytes
    if hasattr(image_obj, "data"):
        return image_obj.data
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Gemini image generation CLI.")
    parser.add_argument("--prompt", required=True, help="Text prompt for image generation.")
    parser.add_argument("--negative", default="", help="Optional negative prompt.")
    parser.add_argument("--model", default="", help="Model name override.")
    parser.add_argument("--aspect", default="", help="Aspect ratio, e.g. 1:1 or 9:16.")
    parser.add_argument("--num", type=int, default=0, help="Number of images to generate.")
    parser.add_argument("--seed", type=int, default=None, help="Optional random seed.")
    parser.add_argument("--mime", default="", help="Output mime type, e.g. image/png.")
    parser.add_argument("--out-dir", default="", help="Output directory override.")
    parser.add_argument("--out-prefix", default="gen", help="Output filename prefix.")
    parser.add_argument("--config", default="tools/image_gen/config.json", help="Config path.")
    parser.add_argument("--dry-run", action="store_true", help="Print request payload only.")
    args = parser.parse_args()

    config_path = Path(args.config)
    config = read_json(config_path)

    api_key = os.environ.get("GEMINI_API_KEY") or config.get("api_key")
    if not api_key:
        print("Missing GEMINI_API_KEY. Set env or add api_key in config.json.")
        return 1

    model = args.model or config.get("model", "imagen-4.0-generate-001")

    image_config = normalize_image_config_keys(config.get("default_image_config", {}))
    if args.aspect:
        image_config["aspect_ratio"] = args.aspect
    if args.num:
        image_config["number_of_images"] = args.num
    if args.seed is not None:
        image_config["seed"] = args.seed
    if args.mime:
        image_config["output_mime_type"] = args.mime

    if args.dry_run:
        print(json.dumps(image_config, indent=2))
        return 0

    client = genai.Client(api_key=api_key)
    if args.negative:
        image_config["negative_prompt"] = args.negative
    config_cls = getattr(types, "GenerateImagesConfig", None) or getattr(types, "GenerateImageConfig", None)
    if config_cls is None:
        print("GenerateImageConfig not found in google.genai.types. Please upgrade google-genai.")
        return 4
    gen_config = config_cls(**image_config)

    generate_fn = getattr(client.models, "generate_images", None) or getattr(client.models, "generate_image", None)
    if generate_fn is None:
        print("generate_image(s) not found on client.models. Please upgrade google-genai.")
        return 5

    response = generate_fn(
        model=model,
        prompt=args.prompt,
        config=gen_config
    )

    images: List[bytes] = []
    generated_list = getattr(response, "generated_images", None)
    if generated_list is None and hasattr(response, "generated_image"):
        generated_list = [response.generated_image]
    if generated_list is None and hasattr(response, "images"):
        generated_list = response.images
    if not generated_list:
        generated_list = []

    for generated_image in generated_list:
        img_bytes = load_image_bytes(generated_image)
        if img_bytes:
            images.append(img_bytes)
    if not images:
        print("No image data found in response.")
        print(response)
        return 3

    output_dir = Path(args.out_dir or config.get("output_dir", "tools/image_gen/outputs"))
    output_dir.mkdir(parents=True, exist_ok=True)

    ts = time.strftime("%Y%m%d_%H%M%S")
    files: List[str] = []
    for i, raw in enumerate(images, start=1):
        filename = f"{args.out_prefix}_{ts}_{i}.png"
        path = output_dir / filename
        path.write_bytes(raw)
        files.append(str(path))

    run_meta = {
        "model": model,
        "prompt": args.prompt,
        "negative_prompt": args.negative,
        "image_config": image_config,
        "outputs": files,
        "timestamp": ts
    }
    write_json(output_dir / f"{args.out_prefix}_{ts}_run.json", run_meta)

    print(f"Saved {len(files)} image(s) to {output_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
