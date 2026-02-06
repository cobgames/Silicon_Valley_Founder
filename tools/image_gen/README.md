# Image Generation Toolchain (Gemini API)

This folder provides a minimal Python toolchain for generating game images via
the Gemini image generation API (google-genai SDK). It is designed to be
provider-agnostic and easy to extend with presets later.

## Directory layout

- `generate.py`             CLI entry for text-to-image generation
- `config.example.json`     Sample config (copy to `config.json`)
- `presets/`                Prompt presets (optional)
- `outputs/`                Generated images and run metadata

## Quick start

1) Install dependencies:

```bash
pip install -r tools/image_gen/requirements.txt
```

2) Set your API key in `tools/image_gen/config.json` (this file is git-ignored).

3) Optional: environment variable overrides the config:

```bash
export GEMINI_API_KEY="YOUR_KEY"
```

If your network requires a proxy, set `HTTPS_PROXY`/`HTTP_PROXY` in shell.

3) Generate an image:

```bash
python tools/image_gen/generate.py --prompt "medieval court, candlelight"
```

## Background removal (transparent-background)

```bash
python tools/image_gen/remove_bg.py --input tools/image_gen/outputs/*.png
```

Options:
- `--mode base|fast` (default: base)
- `--out-dir PATH`
- `--suffix _cutout`

## Business presets

Role avatar (3:4, person_generation=ALLOW_ALL, safety_filter_level=BLOCK_LOW_AND_ABOVE):
```bash
python tools/image_gen/business.py role-avatar --prompt "calm middle-aged manager, soft light"
```
Default output: `tools/image_gen/outputs/avatars/`

Role background (9:16, person_generation=ALLOW_ALL, safety_filter_level=BLOCK_LOW_AND_ABOVE):
```bash
python tools/image_gen/business.py role-background --prompt "quiet office at dusk, warm lamp"
```
Default output: `tools/image_gen/outputs/backgrounds/`

## Web Studio

See `tools/image_gen/web/README.md` for the visual web toolchain.

## Asset manifest

Generate a role-level asset registry from bundles and `Assets/roles`:

```bash
python tools/image_gen/build_asset_manifest.py
```

Output file:
- `tools/image_gen/manifests/asset-manifest.json`

## Asset audit

Run production checks for role prompts and generated assets:

```bash
python tools/image_gen/asset_audit.py
```

Strict mode (non-zero exit when any role is not fully ready):

```bash
python tools/image_gen/asset_audit.py --strict
```

Output file:
- `tools/image_gen/manifests/asset-audit.json`

## Prompt version sync

Auto-manage prompt versions for each role in `bundle.json`:

```bash
python tools/image_gen/prompt_version_sync.py
```

Dry-run:

```bash
python tools/image_gen/prompt_version_sync.py --dry-run
```

What it writes per role:
- `prompt_versions.avatar_prompt`
- `prompt_versions.portrait_prompt`
- `prompt_versions.background_prompt`

Each item contains:
- `version`
- `last_updated`
- `hash`

## Common options

```bash
python tools/image_gen/generate.py \
  --prompt "quiet castle corridor, torch light" \
  --model "imagen-4.0-generate-001" \
  --aspect "9:16" \
  --num 2 \
  --out-prefix "warring-realms"
```

## Notes

- Update `model` in `config.json` to match the latest Imagen model you want to use.
- The tool stores a `run.json` file alongside the outputs for traceability.
- `default_image_config` accepts snake_case and camelCase keys; CLI normalizes to snake_case internally.
