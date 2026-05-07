0.  General (总览与核心)
    存放项目的愿景、核心循环和最高指导原则。

00_Project_Bible.md - 项目圣经 (核心愿景)

内容: 游戏一句话定义 (Elevator Pitch)、核心体验目标 (Cozy/Social)、目标用户画像。

00_Producer_Overview.md - 制作人总览 (Producer Overview)

内容: 制作人视角的目标、范围、下一阶段重点与项目转译方案。

01_Transmutation_Spec_Midlife_Reboot.md - 转译说明书 (中年再出发)

内容: 母体项目转译方案、四维属性映射、情绪与风格锚点、验收指标。

01_Game_Loop_Diagram.md - 核心循环图示

内容: "充值 -> 抽卡 -> 社交/生图 -> 消耗 -> 循环" 的逻辑流程图。

02_Glossary.md - 术语表

内容: 定义 Sparks, Stickers, Energy, Wanderer 等专有名词，统一团队语言。

1.  Systems Design (系统策划)
    核心玩法机制的具体规则说明书。

10_Economy_System.md - 经济系统设计

内容: Sparks 的产出与消耗数值模型、代币与法币的兑换汇率。

11_Membership_System.md - 会员订阅体系

内容: 三级会员 (Wanderer/Resident/Architect) 的权益、定价、UI 表现及权益触发逻辑。

12_Gacha_Sticker_System.md - 盲盒与贴纸系统

内容: 盲盒概率 (Drop Rates)、稀有度定义 (N/R/SR/SSR)、重复处理 (分解) 逻辑。

13_Dream_Creation_System.md - 生图与创作系统

内容: AI 生图的 Prompt 拼接逻辑、分支剧情 (左滑/右滑) 配置、消耗规则。

14_Social_Interaction_System.md - 社交交互系统

内容: 纯贴纸社交规则、送礼流程、点赞与关注机制、Lounge 信息流算法。

15_Album_Collection_System.md - 集邮册与成就系统

内容: 图鉴解锁逻辑、成就达成条件 (Big Spender)、奖励发放。

2.  UI/UX Design (界面与交互)
    线框图、交互流程和界面状态。

20_UX_Flowchart.md - 全局交互流程图

内容: 用户从打开 App 到各个模块的跳转路径 (User Journey Map)。

21_Module_Supply_Spec.md - Supply (商店) 交互规范

内容: 详细的商店页面布局、动效描述（会员卡轮播、盲盒开箱动画）。

22_Module_Explore_Spec.md - Explore (首页) 交互规范

内容: TikTok 式滑动交互细节、手势定义、沉浸式显示规则。

23_Module_Space_Spec.md - Space (创作者看板) 交互规范

内容: 指标看板、项目列表、数据洞察弹层与操作入口。

24_Module_Dream_Spec.md - Dream (编辑器) 交互规范

内容: 输入框交互、卡片预览、发布流程。

3.  Technical Specs (技术规格)
    程序与后端开发文档。

30_Database_Schema.md - 数据库架构

内容: Supabase 表结构 (Tables, Columns, Relationships)。

31_API_Endpoints.md - API 接口定义

内容: 前后端通讯协议 (e.g., POST /api/gacha/draw, GET /api/user/profile).

32_AI_Pipeline_Config.md - AI 接入配置

内容: 调用 Google Gemini/Midjourney 的参数预设、Prompt 模板工程。

33_Analytics_Events.md - 数据埋点定义

内容: 需要追踪的关键事件 (Key Events)，如 gacha_draw_10x, sticker_gift_sent。

34_Technical_Route.md - 技术路线 / 架构路线

内容: 首发 H5/PWA/套壳交付、后端一致性、AI Provider 可插拔、资产强约束、观测与运营策略。

35_AI_Toolchain_Governance.md - AI 工具链治理规范

内容: AI 生成工具的模型矩阵、参数白名单、配置规范、资产台账与发布检查流程。

36_Admin_Web_Control_Tower_Alignment.md - Admin Web 控制台对齐提案

内容: admin-web 与 services/ai/docs 的目标对齐、能力矩阵、差距分析与分阶段落地方案。

36_Admin_Runtime_Release_Architecture.md - Admin 与 Runtime 发布架构

内容: Control Plane / Data Plane 分层、素材写盘、发布快照、canonical 源同步与回滚策略。

4.  Art & Assets (美术与资源)
    美术需求与风格指南。

40_Art_Style_Guide.md - 美术风格指南

内容: 色板 (Color Palette)、字体规范、"Cozy Minimalism" 视觉定义。

41_Asset_List_UI.md - UI 资产清单

内容: 所有的 Icons (SVG/PNG)、按钮样式、通用控件列表。

42_Asset_List_Stickers.md - 贴纸资产清单

内容: 第一赛季 (Season 1) 所有贴纸的名称、稀有度、描述及 Prompt 参考。

43_Asset_List_3D_Props.md - 3D 道具资产清单

内容: 能量吧台 6 个容器、盲盒包装袋、会员卡材质贴图需求。

44_Theme_Packs.md - 主题风格包目录与规划

内容: 官方 Theme Pack 列表、定位与后续扩展待办。

46_Asset_Production_SOP.md - 角色视觉资产生产 SOP

内容: 角色立绘/背景图从提示词到产图到审计到接入的执行闭环与验收门槛。

5.  Business & Operations (商业与运营)
    赚钱与运营相关。

50_Monetization_Strategy.md - 商业化策略

内容: 定价心理学分析、促销活动规划 (首充优惠、节日活动)。

51_Content_Operations.md - 内容运营计划

内容: 官方账号 (Official Bot) 的发帖频率、赛季更新节奏 (Season Roadmap)。

52_PGC_Series_Warring_Realms_Plan.md - PGC 系列制作任务列表（诸国权谋）

内容: 角色/卡牌/结局/Theme 的产出清单、分层建议、健康检查与验收口径。

53_Warring_Realms_Endings_Playbook.md - PGC 结局设计与爽点手册（诸国权谋）

内容: 29 个结局的爽点关键词、触发方式（Condition/Trigger Card）与下一轮迭代建议。

6.  Creator & Modding (创作者与规则包)
    面向 PGC/UGC 创作者的规则包格式、条件语法、发布与安全规范。

60_Creator_Overview.md - 创作者总览

内容: 核心玩法模板、Dream 工坊、创作者分级、通用经济。

61_Ruleset_Pack_Format.md - 规则包格式规范

内容: ruleset/cards/endings/roles 的文件组成建议与版本策略。

62_Condition_Reference.md - 条件语法参考

内容: Condition 字段解释、AND 逻辑、has_tag 规则、0 值陷阱说明。

63_Condition_Cookbook.md - Cookbook（可复制范例）

内容: 弧线连锁、三结局、unique/urgent 使用建议。

64_Card_And_Ending_Spec.md - 卡牌与结局规格

内容: Card/Choice/Ending 字段规范、命名建议。

65_Creator_Tiers_And_Permissions.md - 创作者分级与权限

内容: Tier 0/1/2 能力边界、成长解锁与申请通道建议。

66_Content_Safety_And_Publishing.md - 内容安全与发布策略

内容: L0/L1/L2 发布分级、三层护栏、工具型防误发策略。

67_Quality_Checklist.md - 质量与可玩性检查清单

内容: 结局健康、卡池健康、规则一致性、发布安全检查。

examples/ - 示例配置文件

内容: sample_ruleset/cards/endings 的最小示例，供高级创作者复制与改造。
