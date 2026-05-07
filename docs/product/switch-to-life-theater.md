---
title: '🎭 切换到 Life Theater 模式'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 🎭 切换到 Life Theater 模式

**日期**: 2026-02-04
**修改**: 将主入口切换到 life-theater-web

---

## 📋 修改内容

### 1. 修改主入口 (index.tsx)

**修改前**:

```typescript
const RootApp = appParam === 'life-theater' ? LifeTheaterRouter : PlatformApp;
// 默认: PlatformApp
// 通过 ?app=life-theater 切换到 Life Theater
```

**修改后**:

```typescript
const RootApp = appParam === 'platform' ? PlatformApp : LifeTheaterRouter;
// 默认: LifeTheaterRouter (Life Theater)
// 通过 ?app=platform 切换到 Platform
```

### 2. 集成 UserInfo 到 Life Theater (LifeTheaterApp.tsx)

**添加导入**:

```typescript
import { UserInfo } from '../../src/components/UserInfo';
```

**添加到 header**:

```typescript
<header className="life-theater-header relative z-20">
  <button className="life-theater-logo-button">
    <img src={LOGO_SRC} alt="Life Theater" />
  </button>
  <div className="life-theater-top-actions">
    <UserInfo />  {/* 新增 */}
    <button className="life-theater-icon-button">
      <ShoppingCart />
    </button>
    <button className="life-theater-icon-button">
      <Settings />
    </button>
  </div>
</header>
```

---

## 🎯 现在的访问方式

### 默认入口 - Life Theater

```
http://localhost:3000
```

- 显示 Life Theater 主页
- 可以浏览三个主题（Midlife Reboot, Silicon Valley, Warring Realms）
- 右上角显示 UserInfo（登录/注册）

### 切换到 Platform 模式

```
http://localhost:3000?app=platform
```

- 显示 Platform 主页
- 游戏列表视图
- 右上角显示 UserInfo

---

## 🎨 Life Theater 界面

```
┌─────────────────────────────────────────────────┐
│  [Logo]              [UserInfo] [🛒] [⚙️]       │  ← Header
├─────────────────────────────────────────────────┤
│                                                 │
│              [背景图片]                          │
│                                                 │
│                                                 │
│              [主题卡片]                          │
│              - 标题                              │
│              - 副标题                            │
│              - 描述                              │
│              [进入该主题]                        │
│              [● ○ ○]                            │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## ✅ 功能验证

### Life Theater 模式

- ✅ 默认显示 Life Theater 主页
- ✅ 可以左右滑动浏览主题
- ✅ UserInfo 显示在右上角
- ✅ 可以登录/注册
- ✅ 可以进入游戏
- ✅ 游戏内有保存/加载功能

### Platform 模式

- ✅ 通过 ?app=platform 访问
- ✅ 显示游戏列表
- ✅ UserInfo 正常工作

---

## 🎮 用户体验流程

### Life Theater 流程

```
访问 localhost:3000
  ↓
Life Theater 主页
  ↓
浏览主题（滑动）
  ↓
点击"进入该主题"
  ↓
进入游戏
  ↓
登录（如需保存）
  ↓
玩游戏 + 保存/加载
```

### Platform 流程

```
访问 localhost:3000?app=platform
  ↓
Platform 主页
  ↓
浏览游戏列表
  ↓
点击游戏
  ↓
进入游戏
```

---

## 📝 技术细节

### 路由逻辑

```typescript
// index.tsx
const appParam = new URLSearchParams(window.location.search).get('app');
const RootApp = appParam === 'platform' ? PlatformApp : LifeTheaterRouter;
```

### UserInfo 集成

- Life Theater: 在 header 的 top-actions 中
- Platform: 在 header 的右侧

### 样式适配

- UserInfo 组件使用自己的样式
- 与 Life Theater 的设计语言协调
- 响应式设计，适配移动端

---

## 🚀 下一步建议

### 短期优化

1. 调整 UserInfo 在 Life Theater 中的样式
2. 确保在不同主题背景下可读性
3. 测试移动端体验

### 中期功能

1. 在 Settings 面板中添加"切换到 Platform 模式"选项
2. 记住用户的模式偏好
3. 添加模式切换动画

### 长期规划

1. 统一两种模式的用户体验
2. 共享更多组件和功能
3. 优化性能和加载速度

---

## 🎉 完成状态

- ✅ 主入口切换到 Life Theater
- ✅ UserInfo 集成到 Life Theater
- ✅ 保持 Platform 模式可访问
- ✅ 所有功能正常工作

**现在访问 http://localhost:3000 将直接进入 Life Theater！** 🎭
