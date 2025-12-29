# 44_Theme_Packs.md

**项目名称：** Project Sanctuary  
**文档类型：** 主题风格包（Theme Packs）目录与规划  
**版本：** v1.0  

---

## 中文 (CN)

### 1. 目标
Theme Pack 是“题材审美与 UI 质感”的可复用配置包，用于：
- 让创作者快速获得高质量视觉统一性
- 让 PGC 在不改代码的情况下产出多题材内容
- 降低“开放给创作者写 CSS/HTML”带来的安全与性能风险

当前策略：**官方先提供多套 Theme**，创作者在创作期可随意切换预览；一旦发布到线上版本（Release），Theme 固定到该版本。

### 2. 如何使用 Theme（PGC / 规则包作者）
sv-founder 的 Theme 采用“规则包声明 + Theme Pack 文件”的方式管理：

1) 在 `content/pgc/sv-founder/ruleset.json` 中配置：
- `default_theme_id`：默认主题（进入项目时使用）
- `available_theme_ids`：可选主题列表（供创作期/测试切换）

2) 在 `content/pgc/sv-founder/themes/` 下新增/修改 Theme Pack：
- 文件名建议与 `theme_id` 一致：`<theme_id>.json`
- 每个 Theme Pack 由一组 tokens 组成，分别覆盖三个阶段（GARAGE / HUB / EMPIRE）的基础 UI 色彩与标签

3) 运行时加载与表现：
- 游戏会按回合数将阶段划分为 `garage` / `hub` / `empire`，并从 Theme tokens 中解析对应的 `bg/text/label/accent/ui`。

### 2. sv-founder（第一个 PGC 项目）已提供 5 套 Theme
文件位置：`content/pgc/sv-founder/themes/`

- `clay_default`：Cozy Clay / 治愈粘土（默认、覆盖面最广）
- `otome_pastel`：Otome Pastel / 乙女粉彩（恋爱/乙女受众）
- `anime_pop`：Anime Pop / 二次元明快（二次元/轻快节奏）
- `retro_80s`：Retro 80s / 80年代复古（怀旧、温暖对比）
- `cyber_neon`：Cyber Neon / 赛博霓虹（科技/高 hype、暗底霓虹）

### 3. 测试：在 sv-founder 运行时快速切换 Theme
为了便于调色与审美评估，sv-founder 在开发环境提供一个测试入口：
- 进入游戏后，左上角会出现 `Theme` 按钮（仅用于测试）
- 点击可打开 Theme 列表，选择后会立即切换并保存到本地（下次打开仍会保持）
- 若要恢复默认主题：选择 `default`（或删除本地存储中的主题键）

### 4. 待办（未来可补充）
- `noir_minimal`：黑白极简（高克制、适合“冷幽默/现实讽刺”题材）
- `warm_cafe`：咖啡馆暖调（治愈/日常/ASMR）
- `paper_scrapbook`：手账纸张（手作/拼贴/轻 UGC 氛围）
- `kawaii_toy`：玩具糖果（更低龄但需内容护栏更严格）
- `cinematic_drama`：电影质感（更强的光影层级与对比）

---

## English (EN)

### 1. Goal
Theme Packs are reusable “aesthetic + UI tactility” configs to:
- Give creators high-quality visual coherence quickly
- Enable PGC multi-genre output without code changes
- Avoid the risks of letting creators inject arbitrary CSS/HTML

Policy: official themes first; creators can preview-switch during drafting; once published (Release), the theme is frozen for that release.

### 2. How to Use Themes (PGC / Ruleset Authors)
sv-founder themes are managed via:
1) `content/pgc/sv-founder/ruleset.json`
- `default_theme_id`
- `available_theme_ids`

2) Theme Pack files in `content/pgc/sv-founder/themes/`
- filename should match `theme_id`: `<theme_id>.json`
- tokens define base UI for GARAGE / HUB / EMPIRE stages

3) Runtime mapping
- stage is derived from turn count and resolved to `bg/text/label/accent/ui`.

### 2. sv-founder Themes (5)
Location: `content/pgc/sv-founder/themes/`

- `clay_default` (default)
- `otome_pastel`
- `anime_pop`
- `retro_80s`
- `cyber_neon`

### 3. Dev Test: Runtime Theme Switcher
- A `Theme` button is available in sv-founder runtime (dev/testing) to switch themes and preview instantly.

### 4. Future Ideas
`noir_minimal`, `warm_cafe`, `paper_scrapbook`, `kawaii_toy`, `cinematic_drama`.
