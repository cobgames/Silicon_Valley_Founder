
import React from 'react';
import { SVFounderEngine } from './engine';

/**
 * 硅谷创业者项目的入口描述符
 */
export const SVFounderProject = {
  id: 'sv-founder',
  name: 'Silicon Valley Founder',
  version: '1.0.0',
  // 使用 React.lazy 可以实现动态加载，减少初始首屏体积
  entryComponent: SVFounderEngine,
  
  // 当项目退出时，平台可以在这里做一些全局数据同步
  onProjectExit: (data: any) => {
    console.log("SV Founder Project Exited. Final state:", data);
    // 例如：将游戏内金币的 10% 转化为平台 Sparks
  }
};
