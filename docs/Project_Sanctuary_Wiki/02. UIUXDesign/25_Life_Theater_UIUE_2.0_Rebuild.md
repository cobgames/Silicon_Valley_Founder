# Life Theater UI/UE 2.0 重构规范（制作人/美术总监版）

## 1. 重构目标

本轮不是修单点 BUG，而是统一产品交互语法与视觉语言：

- 统一页面骨架：所有主玩法页面使用同一布局结构，避免页面各自实现导致行为不一致。
- 统一滚动策略：每页仅一个纵向滚动容器，禁用二级滚动。
- 统一视觉组件：头部、资源条、分段切换、主按钮、卡片边框与阴影全部系统化。
- 统一商业入口：Token 永久可见，商店/补给路径固定，结算奖励反馈清晰可感知。

## 2. 设计原则

### 2.1 视觉层级（舞台三层）

- 背景层：主题背景图，承载叙事氛围。
- HUD 层：顶部信息（返回、标题、Token）固定，保证核心操作稳定。
- 内容层：唯一滚动区，承载卡片与列表。

### 2.2 交互规则

- 纵向浏览优先：列表页面必须支持自然纵向滑动。
- 横向交互仅限明确组件（如角色轮播），不可抢占整页手势。
- 主 CTA 固定语义：深色胶囊按钮代表“推进主流程”。
- 次 CTA 固定语义：浅色按钮代表“辅助功能/导航”。

## 3. 技术架构约束（一次性解决滚动问题）

新增统一骨架组件：

- `views/ui/TheaterScreenScaffold.tsx`
  - `TheaterScreenScaffold`：页面骨架
  - `TheaterHeaderBar`：统一头部（返回 + 标题 + Token）
  - `TheaterSegmentTabs`：统一分段切换

约束如下：

- 页面结构固定为：`header -> toolbar -> main(scroll) -> footer(optional)`。
- `main` 为唯一滚动容器，必须包含：
  - `overflow-y-auto`
  - `WebkitOverflowScrolling: 'touch'`
  - `touchAction: 'pan-y'`
  - `overscrollBehaviorY: 'contain'`
- 禁止在 `main` 内再放独立可滚动容器（非必要弹层除外）。

## 4. 本阶段落地范围（Phase B）

已先重构以下页面为 2.0 架构：

- `views/GraveyardView.tsx`（ARCHIVES）
  - 接入统一 Header/Segment/Progress 风格
  - 使用单一滚动容器
  - 卡片状态（Locked/Unlocked）视觉统一
- `views/MenuView.tsx`（角色选择）
  - 接入统一 Header
  - 角色轮播手势改为“横向意图识别”，避免与纵向滚动冲突
  - 四维信息卡统一化，并支持项目内四维图标素材映射

## 5. 下一阶段（建议）

- `views/ShopView.tsx`、`views/EndingView.tsx` 迁移到同一骨架，完成全链路一致性。
- 抽离通用视觉 token（圆角、阴影、字号、间距、动效）到集中配置。
- 增加 UI 回归清单：
  - 小屏（<= 740h）可完整触达主按钮
  - iOS Safari 连续滚动无卡顿
  - Android WebView 纵向滚动/横向轮播不冲突

