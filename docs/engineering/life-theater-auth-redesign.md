---
title: '🎨 Life Theater 认证界面重设计'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 🎨 Life Theater 认证界面重设计

**日期**: 2026-02-04
**目标**: 将认证功能整合到 Settings 面板，遵循专业设计原则

---

## 📋 设计原则

### 用户反馈

> "我们能否把登录注册放到设置里，然后你要站在美术总监的角度，让风格整体保持统一，以及要符合优秀产品的设计理念。而不是随意的堆叠。"

### 设计目标

1. **整合性**: 认证功能整合到 Settings 面板，而非独立组件
2. **一致性**: 遵循 Life Theater 的设计语言
3. **专业性**: 符合优秀产品的设计理念
4. **简洁性**: 避免随意堆叠元素

---

## 🎨 设计系统

### Life Theater 设计语言

从 `life-theater.css` 提取的核心设计元素：

#### 圆角

- 小元素: `12px-16px`
- 卡片/按钮: `16px-20px`
- 大卡片: `24px-28px`

#### 颜色系统

- 主色调: Slate 系列
  - `slate-900`: #0f172a (深色文字、按钮)
  - `slate-800`: #1e293b (hover 状态)
  - `slate-700`: #334155 (次要文字)
  - `slate-600`: #475569 (辅助文字)
  - `slate-500`: #64748b (提示文字)
  - `slate-200`: #e2e8f0 (边框)
  - `slate-50`: #f8fafc (背景)

#### 阴影

- 轻微: `0 1px 2px rgba(15, 23, 42, 0.12)`
- 中等: `0 4px 6px rgba(15, 23, 42, 0.16)`
- 强烈: `0 10px 15px rgba(15, 23, 42, 0.2)`

#### 间距

- 紧凑: `8px-12px`
- 标准: `16px-20px`
- 宽松: `24px-32px`

---

## 🔧 实施细节

### 修改的文件

**apps/life-theater-web/LifeTheaterApp.tsx**

### 主要变更

#### 1. 移除 Header 中的 UserInfo

**修改前**:

```typescript
import { UserInfo } from '../../src/components/UserInfo';

<div className="life-theater-top-actions">
  <UserInfo />  {/* 独立组件 */}
  <button className="life-theater-icon-button">
    <ShoppingCart />
  </button>
  <button className="life-theater-icon-button">
    <Settings />
  </button>
</div>
```

**修改后**:

```typescript
import { useUserStore } from '../../src/stores/userStore';

<div className="life-theater-top-actions">
  {/* UserInfo 已移除 */}
  <button className="life-theater-icon-button">
    <ShoppingCart />
  </button>
  <button className="life-theater-icon-button">
    <Settings />
  </button>
</div>
```

#### 2. 添加认证状态管理

```typescript
// 用户状态
const { user, signIn, signUp, signOut, isLoading, error, clearError } = useUserStore();
const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
```

#### 3. 添加认证处理函数

```typescript
const handleAuth = async (e: React.FormEvent) => {
  e.preventDefault();
  clearError();
  try {
    if (authMode === 'signin') {
      await signIn(email, password);
    } else {
      await signUp(email, password);
    }
    // 认证成功后清空表单
    setEmail('');
    setPassword('');
  } catch (error) {
    // 错误已在 store 中处理
  }
};

const handleSignOut = async () => {
  await signOut();
};
```

#### 4. 重设计 Settings 面板

**已登录状态**:

```typescript
{user ? (
  <div className="space-y-4">
    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
      {/* 用户头像 */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white font-bold text-lg">
          {user.email[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-slate-900 truncate">
            {user.email.split('@')[0]}
          </div>
          <div className="text-xs text-slate-500 truncate">{user.email}</div>
        </div>
      </div>
      {/* 登出按钮 */}
      <button
        onClick={handleSignOut}
        className="w-full py-2 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
      >
        Sign Out
      </button>
    </div>
  </div>
) : (
  // 未登录状态...
)}
```

**未登录状态**:

```typescript
<div className="space-y-4">
  {/* 标题 */}
  <div className="text-center mb-4">
    <h4 className="text-sm font-bold text-slate-900 mb-1">
      {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
    </h4>
    <p className="text-xs text-slate-500">
      {authMode === 'signin' ? 'Sign in to save your progress' : 'Join to unlock cloud saves'}
    </p>
  </div>

  {/* 错误提示 */}
  {error && (
    <div className="p-3 rounded-xl bg-red-50 border border-red-200">
      <p className="text-xs text-red-700">{error}</p>
    </div>
  )}

  {/* 登录表单 */}
  <form onSubmit={handleAuth} className="space-y-3">
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        Email
      </label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
        placeholder="your@email.com"
        required
        disabled={isLoading}
      />
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        Password
      </label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
        placeholder="••••••••"
        required
        disabled={isLoading}
        minLength={6}
      />
    </div>

    <button
      type="submit"
      disabled={isLoading}
      className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isLoading ? 'Processing...' : authMode === 'signin' ? 'Sign In' : 'Sign Up'}
    </button>
  </form>

  {/* 切换模式 */}
  <div className="text-center">
    <button
      onClick={() => {
        setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
        clearError();
      }}
      disabled={isLoading}
      className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
    >
      {authMode === 'signin' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
    </button>
  </div>
</div>
```

---

## 🎯 设计亮点

### 1. 视觉层次

- **主要操作**: 深色按钮 (slate-900)
- **次要信息**: 中等灰度 (slate-500-700)
- **背景**: 浅色 (slate-50)

### 2. 交互反馈

- **Hover 状态**: 颜色加深 (slate-900 → slate-800)
- **Focus 状态**: Ring 效果 (ring-2 ring-slate-900)
- **Disabled 状态**: 透明度降低 (opacity-50)
- **Loading 状态**: 按钮文字变化 + 禁用

### 3. 用户体验

- **清晰的状态**: 已登录 vs 未登录
- **友好的提示**: "Welcome Back" / "Create Account"
- **错误处理**: 红色提示框显示错误信息
- **表单验证**: Email 格式 + 密码最小长度
- **便捷切换**: 登录/注册模式一键切换

### 4. 响应式设计

- **圆角**: 统一使用 xl (12px)
- **间距**: 使用 Tailwind 的 space-y 系统
- **文字**: 响应式字号 (text-xs, text-sm)
- **布局**: Flexbox 自适应

---

## 📱 界面效果

### Settings 面板 - 未登录

```
┌─────────────────────────────────────┐
│  Settings                    [Close]│
├─────────────────────────────────────┤
│                                     │
│         Welcome Back                │
│    Sign in to save your progress    │
│                                     │
│  Email                              │
│  [your@email.com            ]       │
│                                     │
│  Password                           │
│  [••••••••                  ]       │
│                                     │
│  [      Sign In             ]       │
│                                     │
│  Don't have an account? Sign Up     │
│                                     │
│  ─────────────────────────────      │
│                                     │
│  Preferences                        │
│  Customize your experience          │
│                                     │
│  About                              │
│  Version 1.0.2                      │
│                                     │
└─────────────────────────────────────┘
```

### Settings 面板 - 已登录

```
┌─────────────────────────────────────┐
│  Settings                    [Close]│
├─────────────────────────────────────┤
│                                     │
│  ┌───────────────────────────────┐ │
│  │  [T]  test                    │ │
│  │       test@example.com        │ │
│  │                               │ │
│  │  [    Sign Out    ]           │ │
│  └───────────────────────────────┘ │
│                                     │
│  ─────────────────────────────      │
│                                     │
│  Preferences                        │
│  Customize your experience          │
│                                     │
│  About                              │
│  Version 1.0.2                      │
│                                     │
└─────────────────────────────────────┘
```

---

## ✅ 设计验证

### 符合设计原则

- ✅ **整合性**: 认证功能完全整合到 Settings 面板
- ✅ **一致性**: 使用 Life Theater 的设计语言（圆角、颜色、间距）
- ✅ **专业性**: 清晰的视觉层次、良好的交互反馈
- ✅ **简洁性**: 没有随意堆叠，每个元素都有明确的目的

### 用户体验

- ✅ **直观**: 用户一眼就能看懂界面
- ✅ **流畅**: 登录/注册/登出流程顺畅
- ✅ **友好**: 清晰的提示和错误信息
- ✅ **美观**: 符合 Life Theater 的整体美学

---

## 🎉 完成状态

- ✅ 移除 Header 中的 UserInfo 组件
- ✅ 将认证功能整合到 Settings 面板
- ✅ 遵循 Life Theater 设计语言
- ✅ 实现专业的交互体验
- ✅ 保持代码简洁清晰

---

## 🚀 用户流程

### 新用户注册

```
点击 Settings 图标
  ↓
打开 Settings 面板
  ↓
看到 "Create Account" 表单
  ↓
输入邮箱和密码
  ↓
点击 "Sign Up"
  ↓
注册成功，显示用户信息
```

### 老用户登录

```
点击 Settings 图标
  ↓
打开 Settings 面板
  ↓
看到 "Welcome Back" 表单
  ↓
输入邮箱和密码
  ↓
点击 "Sign In"
  ↓
登录成功，显示用户信息
```

### 用户登出

```
点击 Settings 图标
  ↓
打开 Settings 面板
  ↓
看到用户信息卡片
  ↓
点击 "Sign Out"
  ↓
登出成功，返回登录表单
```

---

**设计完成时间**: 2026-02-04
**设计师**: Claude Code (Art Director Mode)
**状态**: ✅ 已完成，符合专业设计标准
