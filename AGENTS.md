# AGENTS.md

## 项目概览
轻量五子棋游戏，纯前端实现，支持单人模式(对AI)和双人本地对战模式。

## 技术栈
- HTML5 Canvas 绘制棋盘
- 原生 JavaScript (ES5 兼容)
- CSS3 (变量、动画、响应式)
- Python SimpleHTTPServer 静态文件服务

## 目录结构
```
.
├── index.html          # 主页面
├── styles/
│   └── main.css        # 样式文件
├── scripts/
│   └── game.js         # 游戏核心逻辑 + AI算法
├── .coze               # 项目配置
└── DESIGN.md           # 设计规范
```

## 核心功能
- **棋盘绘制**: Canvas 15x15 棋盘，支持高DPI屏幕
- **落子**: 点击/触摸落子，带最后一步标记
- **胜负判定**: 四方向检测五连珠，胜利连线闪烁动画
- **AI对手**: 评分系统(进攻+防守)，候选位置筛选
- **悔棋**: 单人模式悔两步，双人模式悔一步
- **模式切换**: 单人/双人一键切换
- **响应式**: 适配PC和移动端

## 构建与运行
- 开发: `python -m http.server ${DEPLOY_RUN_PORT} --bind 0.0.0.0`
- 无构建步骤，纯静态文件
