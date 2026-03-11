# 部署指南 - 高尔夫线索挖掘系统

## 1. 环境要求

| 组件 | 版本 | 说明 |
|------|------|------|
| Node.js | 18+ | 运行时 |
| ADB | 1.0.41 | Android调试桥 |
| OpenClaw | 最新 | 运行平台 |

## 2. 目录结构

```
/home/botdrop/projects/golf-lead-gen/
├── docs/                    # 文档
│   ├── prd/                 # 需求文档
│   ├── design/              # 设计文档
│   ├── architecture/        # 架构文档
│   ├── test-reports/        # 测试报告
│   └── reviews/             # 审查报告
├── skills/
│   └── scrape-xhs-golf/     # 技能主目录
│       ├── index.js         # 采集器
│       ├── workflow.js      # 工作流
│       ├── config.json      # 配置
│       ├── SKILL.md         # 技能说明
│       └── lib/             # 库文件
│           ├── scoring.js   # 评分
│           └── anti-detect.js
└── .env                     # 环境变量
```

## 3. 配置文件

### .env
```bash
FEISHU_APP_ID=cli_xxx
FEISHU_APP_SECRET=xxx
FEISHU_BITABLE_TOKEN=EuwzbH5T8aoXN7sPNopc8NxRnYf
FEISHU_TABLE_ID=tbl6kJpxDWRSEdr9
```

### config.json
```json
{
  "name": "scrape-xhs-golf",
  "version": "3.0.0",
  "settings": {
    "antiDetect": {
      "minDelay": 2000,
      "maxDelay": 5000,
      "randomBehaviorChance": 0.3
    }
  }
}
```

## 4. 运行命令

### 开发模式
```bash
node workflow.js --city=深圳 --type=coach --limit=3
```

### 生产模式（子代理）
```
用子代理采集深圳的高尔夫教练
```

## 5. 监控指标

| 指标 | 告警阈值 |
|------|----------|
| 采集失败率 | >20% |
| 执行时间 | >5分钟 |
| 内存占用 | >200MB |

## 6. 故障排查

| 问题 | 排查步骤 |
|------|----------|
| ADB连接失败 | `adb devices` 检查连接 |
| 小红书未登录 | 手动打开APP登录 |
| 采集超时 | 检查网络，增加timeout |

---
*作者: 程运 (DevOps Agent)*
*日期: 2026-03-05*
