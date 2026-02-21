# 🎯 Task 1.2 实施计划 - 方案 B（完整集成）

**日期**: 2026-02-04
**方案**: 方案 B - 重构游戏引擎支持云端保存/加载
**预计时间**: 2-3 小时

---

## 📋 目标

实现完整的游戏内保存/加载功能，允许玩家在游戏进行中的任何时刻保存进度到云端，并能够从云端恢复游戏状态。

---

## 🏗️ 架构设计

### 当前架构
```
PlatformRouter
  └─ ProjectContainer
      └─ PgcSeriesEngine (useGameEngine)
          └─ GameView (纯展示组件)
```

### 目标架构
```
PlatformRouter
  └─ ProjectContainer
      └─ PgcSeriesEngine (useGameEngine + 保存/加载能力)
          └─ GameView (+ GameSave 组件)
```

---

## 📝 实施步骤

### 步骤 1: 扩展 useGameEngine Hook ⭐⭐⭐⭐⭐

**文件**: `hooks/useGameEngine.ts`

**新增功能**:

#### 1.1 导出完整游戏状态
```typescript
const exportGameState = useCallback(() => {
  return {
    // 游戏状态
    gameState,
    view,

    // 角色和配置
    selectedRoleIndex,
    selectedPerks,
    activeSeed,
    activeGameMode,

    // 元数据
    meta,

    // 时间戳
    savedAt: new Date().toISOString(),
  };
}, [gameState, view, selectedRoleIndex, selectedPerks, activeSeed, activeGameMode, meta]);
```

#### 1.2 导入游戏状态
```typescript
const importGameState = useCallback((savedState: any) => {
  try {
    // 恢复游戏状态
    setGameState(savedState.gameState);
    setView(savedState.view);

    // 恢复角色和配置
    setSelectedRoleIndex(savedState.selectedRoleIndex);
    setSelectedPerks(savedState.selectedPerks);
    setActiveSeed(savedState.activeSeed);
    setActiveGameMode(savedState.activeGameMode);

    // 恢复元数据
    setMeta(savedState.meta);

    // 如果有游戏状态，切换到游戏视图
    if (savedState.gameState && savedState.view === View.GAME) {
      setView(View.GAME);
    }

    return true;
  } catch (error) {
    console.error('Failed to import game state:', error);
    return false;
  }
}, []);
```

#### 1.3 返回新方法
```typescript
return {
  // ... 现有返回值
  exportGameState,
  importGameState,
};
```

---

### 步骤 2: 修改 PgcSeriesEngine ⭐⭐⭐⭐

**文件**: `projects/pgc-series/PgcSeriesEngine.tsx`

**修改内容**:

#### 2.1 传递保存/加载方法到 GameView
```typescript
case GameViewType.GAME:
  return engine.gameState ? (
    <GameView
      gameState={engine.gameState}
      role={engine.selectedRole}
      theme={engine.theme as ResolvedStageTheme}
      ruleset={series.bundle.ruleset}
      prevStats={engine.prevStats}
      triggerShake={engine.triggerShake}
      projectedEffect={engine.projectedEffect}
      setProjectedEffect={engine.setProjectedEffect}
      onChoice={engine.handleChoice}
      onQuit={handleBackToPlatform}
      debugTheme={engine.debugTheme}
      // 新增：保存/加载方法
      onExportState={engine.exportGameState}
      onImportState={engine.importGameState}
      projectId={seriesId}
    />
  ) : null;
```

---

### 步骤 3: 扩展 GameView 组件 ⭐⭐⭐⭐⭐

**文件**: `views/GameView.tsx`

**修改内容**:

#### 3.1 添加 Props
```typescript
interface GameViewProps {
  // ... 现有 props
  onExportState?: () => any;
  onImportState?: (state: any) => boolean;
  projectId?: string;
}
```

#### 3.2 导入组件
```typescript
import { GameSave } from '../src/components/GameSave';
import { useUserStore } from '../src/stores/userStore';
```

#### 3.3 添加 GameSave 组件
```typescript
export const GameView: React.FC<GameViewProps> = ({
  // ... 现有 props
  onExportState,
  onImportState,
  projectId,
}) => {
  const { user } = useUserStore();
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // 处理加载游戏
  const handleLoadGame = (loadedState: any) => {
    if (onImportState) {
      const success = onImportState(loadedState);
      if (success) {
        playSfx('START');
      } else {
        alert('加载游戏失败');
      }
    }
  };

  return (
    <div>
      {/* 现有内容 */}

      {/* 保存/加载按钮 */}
      {user && onExportState && onImportState && projectId && (
        <div className="absolute top-4 left-4 z-50">
          <GameSave
            projectId={projectId}
            gameState={onExportState()}
            onLoad={handleLoadGame}
          />
        </div>
      )}

      {/* ... 其他内容 */}
    </div>
  );
};
```

---

### 步骤 4: 测试验证 ⭐⭐⭐⭐⭐

#### 4.1 功能测试
- [ ] 游戏进行中可以保存
- [ ] 保存后可以看到存档列表
- [ ] 可以加载之前的存档
- [ ] 加载后游戏状态正确恢复
- [ ] 多个存档可以独立管理

#### 4.2 边界测试
- [ ] 未登录时不显示保存按钮
- [ ] 保存失败时有错误提示
- [ ] 加载失败时有错误提示
- [ ] 网络错误时的处理

#### 4.3 状态恢复测试
- [ ] 当前卡牌正确恢复
- [ ] 四维属性正确恢复
- [ ] 回合数正确恢复
- [ ] 标签（tags）正确恢复
- [ ] 历史记录正确恢复
- [ ] 选择的角色正确恢复
- [ ] 购买的道具正确恢复

---

## 🎯 成功标准

### 必须满足
- ✅ 游戏进行中可以随时保存
- ✅ 可以从云端加载游戏
- ✅ 游戏状态完整恢复
- ✅ 不影响现有游戏逻辑
- ✅ UI 美观且易用

### 期望满足
- ✅ 支持多个存档
- ✅ 显示存档时间
- ✅ 可以删除存档
- ✅ 存档有描述信息

---

## 🔧 技术细节

### 保存的数据结构
```typescript
interface SavedGameState {
  // 游戏核心状态
  gameState: {
    stats: Stats;
    tags: string[];
    turnCount: number;
    currentCard: Card | null;
    history: HistoryEntry[];
    isGameOver: boolean;
    ending: Ending | null;
    seed: string;
    gameMode: GameMode;
  };

  // 视图状态
  view: View;

  // 角色和配置
  selectedRoleIndex: number;
  selectedPerks: ShopItem[];
  activeSeed: string;
  activeGameMode: GameMode;

  // 元数据
  meta: MetaData;

  // 时间戳
  savedAt: string;
}
```

### 数据流
```
用户点击保存
  ↓
GameView 调用 onExportState()
  ↓
useGameEngine.exportGameState() 返回完整状态
  ↓
GameSave 组件调用 gameStore.createGame()
  ↓
保存到 Supabase
  ↓
显示成功提示

用户点击加载
  ↓
GameSave 显示存档列表
  ↓
用户选择存档
  ↓
GameView 调用 onImportState(state)
  ↓
useGameEngine.importGameState() 恢复状态
  ↓
切换到游戏视图
  ↓
游戏继续
```

---

## ⚠️ 注意事项

### 1. 状态一致性
- 确保所有状态都被保存
- 确保恢复时状态完整
- 处理版本兼容性问题

### 2. 错误处理
- 保存失败时的回退
- 加载失败时的提示
- 网络错误的处理

### 3. 性能考虑
- 保存操作不阻塞游戏
- 加载时显示加载状态
- 大存档的处理

### 4. 用户体验
- 保存成功有明确反馈
- 加载时有确认提示
- 覆盖存档时有警告

---

## 📊 预期收益

### 用户价值
- ✅ 可以随时保存游戏进度
- ✅ 不怕意外关闭浏览器
- ✅ 可以在不同设备继续游戏
- ✅ 可以尝试不同的选择路径

### 技术价值
- ✅ 游戏引擎更加灵活
- ✅ 为未来功能打下基础
- ✅ 提升代码质量
- ✅ 完善的状态管理

---

## 🚀 开始实施

按照以下顺序执行：
1. ✅ 创建实施计划（本文档）
2. ⏳ 修改 useGameEngine.ts
3. ⏳ 修改 PgcSeriesEngine.tsx
4. ⏳ 修改 GameView.tsx
5. ⏳ 测试验证
6. ⏳ 文档更新
7. ⏳ 提交代码

---

**准备开始实施！** 🚀
