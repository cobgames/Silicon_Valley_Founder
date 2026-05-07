# 42_Asset_Naming_Convention.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 资产命名与文件规范 (Asset Naming & File Specification)
**适用对象：** 3D 建模师、UI 设计师、前端开发、后端架构师
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/04_Art_Assets/42_Asset_Naming_Convention.md

---

## 1. 命名核心原则 (Naming Philosophy)

为了实现自动化部署与 Supabase 代码层逻辑调取，所有资产命名必须遵循：

- **全小写**：避免跨系统（Linux/Windows/macOS）导致的大小写敏感问题。
- **下划线分割**：统一使用 `_` 作为字段分隔符。
- **自描述性**：文件名即代表了其在业务逻辑中的层级（赛季-卡包-稀有度-编号）。

---

## 2. 贴纸资产命名 (Sticker Assets)

**格式：** `stk_s[赛季]_[卡包]_[稀有度]_[编号]_[语义名].[后缀]`

### 2.1 字段定义

- **stk**: 前缀，代表 Sticker。
- **s01**: 赛季号（Season 01）。
- **p02**: 卡包号（Pack 02）。
- **ssr**: 稀有度标识 (`n`, `r`, `sr`, `ssr`, `sp`)。
- **001**: 三位唯一流水号。
- **lighthouse**: 语义化描述（仅限英文）。

### 2.2 示例

- `stk_s01_p01_n_005_sprout.webp`: S1卡包1中的第5张普通贴纸“萌芽”。
- `stk_s01_p02_ssr_001_whale.glb`: S1卡包2中的第1张SSR贴纸“云鲸”的3D模型。

---

## 3. UI 与 系统图标命名 (UI & System Icons)

**格式：** `ui_[类别]_[功能]_[状态].[后缀]`

### 3.1 类别定义

- **icon**: 基础图标（如设置、返回）。
- **btn**: 按钮组件。
- **bg**: 背景图或装饰纹理。
- **nav**: 底部导航栏专用。

### 3.2 示例

- `ui_nav_explore_active.svg`: 导航栏“探索”按钮的激活状态图标。
- `ui_btn_gacha_10x_pressed.webp`: 10连抽按钮被按下的粘土反馈图。
- `ui_icon_spark_small.png`: 顶部余额栏使用的小型 Sparks 图标。

---

## 4. 3D 道具与环境资产 (3D Props & Environment)

**格式：** `prop_[所属模块]_[名称].[后缀]`

### 4.1 示例

- `prop_supply_jar_500.glb`: 商店中 500 档位的玻璃罐模型。
- `prop_space_floor_clay_01.ktx2`: 个人空间中 01 号粘土材质的地砖贴图。
- `prop_membership_card_architect.glb`: 造梦师会员卡的 3D 实体模型。

---

## 5. 音效资产命名 (Audio/ASMR Assets)

**格式：** `snd_[类别]_[动作].[后缀]`

### 5.1 类别定义

- **ui**: 系统反馈音（点击、弹窗）。
- **fx**: 物理反馈音（撕纸、粘土摩擦）。
- **bgm**: 背景音乐。
- **asmr**: 梦境环境音。

### 5.2 示例

- `snd_fx_paper_tear.mp3`: 盲盒开箱的撕纸声。
- `snd_ui_gacha_win_ssr.wav`: 抽中 SSR 时的庆典音效。
- `snd_asmr_rain_on_window.mp3`: 梦境“雨窗”的循环环境音。

---

## 6. 云端目录结构 (Cloud Storage Directory)

在 Supabase Storage 中，资产按照以下目录树存放：

```text
/sanctuary-assets
  /stickers
    /s01
      /p01
      /p02
  /ui
    /icons
    /buttons
    /backgrounds
  /props
    /models
    /textures
  /audio
    /sfx
    /bgm
  /user_generated
    /dreams (用户生成的 AI 图片)
    /avatars (用户头像)

7. 技术强制规范 (Technical Constraints)
图片格式：

静态图：统一使用 .webp，质量设为 80。

动图：使用 .lottie (JSON) 或 .webm（透明视频）。

3D 格式：

模型：.glb（嵌入纹理）。

贴图：.ktx2 (GPU 压缩格式)。

分辨率：

UI 图标：256x256。

贴纸原画：1024x1024。

背景墙纸：1170x2532 (适配主流全面屏)。

8. 待办事项 (To-Do)
[ ] 编写一个 Python 脚本，自动扫描本地目录并校验是否符合命名规范。

[ ] 在 Supabase 数据库中更新 stickers 表，确保 image_url 字段严格匹配此命名逻辑。

[ ] 通知所有外包美术团队，不符合此命名规范的作品将无法通过验收。
```
