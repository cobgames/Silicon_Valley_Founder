<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1rCB9QNW5NhlcSaoE6O9b6Iu7559CTlUv

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
   - Note: this repo includes `.npmrc` with `legacy-peer-deps=true` to avoid React 19 peer-dep conflicts (e.g. `framer-motion`).
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## NPM Scripts

- `npm run dev`: Start local dev server
- `npm run build`: Production build
- `npm run preview`: Preview production build locally
- `npm run typecheck`: TypeScript typecheck (`tsc --noEmit`)
- `npm run validate:pack -- --input <path>`: Validate a ruleset bundle JSON (schema + health checks)
  - Example: `npm run validate:pack -- --input "docs/Project_Sanctuary_Wiki/06. Creator & Modding/examples/sample_bundle.json"`

## 📚 Documentation

- **[Documentation Center](./docs/INDEX.md)** - Complete project documentation index
- **[Developer Guide](./CLAUDE.md)** - Guide for Claude Code development
- **[AI Service Documentation](./services/ai/README.md)** - AI content generation service
- **[Project Wiki](./docs/Project_Sanctuary_Wiki/)** - Detailed design documentation
