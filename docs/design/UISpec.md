# UI Spec - 高尔夫线索挖掘系统

## MVP 界面规格

### 概述
MVP 阶段采用**零前端开发**策略，以飞书多维表格为核心交互界面。

---

## 飞书多维表格设计

### 表格结构

| 序号 | 字段名 | 字段类型 | 必填 | 说明 |
|------|--------|----------|------|------|
| 1 | xhs_id | 文本 | ✅ | 小红书号，唯一标识 |
| 2 | nickname | 文本 | ✅ | 用户昵称 |
| 3 | profile_url | URL | ✅ | 小红书主页链接 |
| 4 | user_type | 单选 | ✅ | 高尔夫教练/场地提供方/无效 |
| 5 | ad_score | 数字 | ✅ | 广告诉求得分 0-100 |
| 6 | ai_analysis | 多行文本 | ✅ | AI 诊断分析 |
| 7 | dm_draft | 多行文本 | ✅ | AI 生成的破冰话术 |
| 8 | ip_location | 文本 | - | IP 属地 |
| 9 | followers | 数字 | - | 粉丝数 |
| 10 | bio_text | 多行文本 | - | 个人简介 |
| 11 | post_location | 文本 | - | 帖子 POI |
| 12 | recent_titles | 多行文本 | - | 最近 3 条帖子标题 |
| 13 | exec_status | 单选 | ✅ | 待发送/已私信/已回复/放弃 |
| 14 | notes | 多行文本 | - | 业务员备注 |
| 15 | created_at | 日期 | ✅ | 创建时间 |
| 16 | updated_at | 日期 | ✅ | 更新时间 |

### 字段配置详情

#### user_type（单选）
```
选项：
- 高尔夫教练
- 场地提供方
- 无效线索

默认值：高尔夫教练
```

#### exec_status（单选）
```
选项：
- 待发送（默认）
- 已私信
- 已回复
- 放弃

颜色标记：
- 待发送：灰色
- 已私信：蓝色
- 已回复：绿色
- 放弃：红色
```

#### ad_score（数字）
```
范围：0-100
显示格式：数值 + 进度条颜色
  - 0-40：红色（低优先级）
  - 41-69：黄色（中优先级）
  - 70-100：绿色（高优先级）
```

### 视图配置

#### 视图 1：全部线索（默认）
- 排序：按 ad_score 降序
- 筛选：无
- 分组：无

#### 视图 2：高分线索
- 筛选：ad_score ≥ 70
- 排序：按 ad_score 降序
- 分组：按 user_type

#### 视图 3：待处理
- 筛选：exec_status = "待发送"
- 排序：按 ad_score 降序

#### 视图 4：已处理
- 筛选：exec_status ≠ "待发送"
- 分组：按 exec_status

### 表单视图
用于业务员快速查看单条线索详情：
- 上半区：用户信息（只读）
- 中间区：AI 分析和话术（可复制）
- 下半区：执行状态和备注（可编辑）

---

## 飞书机器人通知设计

### 消息模板 1：采集开始
```json
{
  "msg_type": "interactive",
  "card": {
    "header": {
      "title": { "tag": "plain_text", "content": "🔍 开始采集线索" },
      "template": "blue"
    },
    "elements": [
      { "tag": "div", "text": { "tag": "lark_md", "content": "**城市：**{{city}}" } },
      { "tag": "div", "text": { "tag": "lark_md", "content": "**类型：**{{type}}" } },
      { "tag": "div", "text": { "tag": "lark_md", "content": "**关键词：**{{keywords}}" } },
      { "tag": "note", "elements": [{ "tag": "plain_text", "content": "预计耗时 15-30 分钟..." }] }
    ]
  }
}
```

### 消息模板 2：采集完成
```json
{
  "msg_type": "interactive",
  "card": {
    "header": {
      "title": { "tag": "plain_text", "content": "✅ 线索采集完成" },
      "template": "green"
    },
    "elements": [
      { "tag": "div", "text": { "tag": "lark_md", "content": "**城市：**{{city}}" } },
      { "tag": "div", "text": { "tag": "lark_md", "content": "**采集数量：**{{total}} 条" } },
      { "tag": "div", "text": { "tag": "lark_md", "content": "**有效线索：**{{valid}} 条" } },
      { "tag": "div", "text": { "tag": "lark_md", "content": "**高分线索：**{{high_score}} 条 (≥70分)" } },
      {
        "tag": "action",
        "actions": [{
          "tag": "button",
          "text": { "tag": "plain_text", "content": "查看飞书表格" },
          "url": "{{feishu_table_url}}",
          "type": "primary"
        }]
      }
    ]
  }
}
```

### 消息模板 3：采集异常
```json
{
  "msg_type": "interactive",
  "card": {
    "header": {
      "title": { "tag": "plain_text", "content": "⚠️ 采集任务异常" },
      "template": "red"
    },
    "elements": [
      { "tag": "div", "text": { "tag": "lark_md", "content": "**错误信息：**{{error_message}}" } },
      { "tag": "div", "text": { "tag": "lark_md", "content": "**建议处理：**{{suggestion}}" } }
    ]
  }
}
```

---

## OpenClaw 交互设计

### 对话流程

#### 用户发起任务
```
用户：帮我采集深圳的高尔夫教练线索

系统：
收到任务，开始采集深圳地区高尔夫教练线索。

📋 任务配置：
- 城市：深圳
- 类型：高尔夫教练
- 关键词：深圳 高尔夫教练、深圳 高尔夫下场带教、深圳 高尔夫新手入门

⏳ 预计耗时 15-30 分钟，采集完成后会推送结果到飞书表格。
```

#### 用户查询进度
```
用户：采集进度怎么样了？

系统：
📊 采集进度：68%

已采集：17 条
有效线索：14 条
高分线索：9 条

预计还需 5-10 分钟完成。
```

#### 用户查看结果
```
用户：把高分线索发给我

系统：
🏆 深圳高尔夫教练 - 高分线索 TOP 5

1. **王教练** (90分)
   粉丝：1200 | IP：广东
   分析：近期推199元体验课，简介留微信，急需同城客流
   话术：哈喽教练，刚看了您纠正挥杆的视频...
   [查看主页](小红书链接)

2. **李教练** (85分)
   ...

👉 完整数据已同步到飞书表格
```

---

## 设计交付物清单

| 文件 | 状态 | 说明 |
|------|------|------|
| UXFlow.md | ✅ 已完成 | 用户旅程和交互流程 |
| UISpec.md | ✅ 已完成 | 界面规格说明 |
| Wireframe.json | ⏳ 可选 | MVP 阶段无需 |
| 飞书表格模板 | ⏳ 待创建 | 需要配置飞书 API |

---

*设计者：宋绘 (Design Agent)*
*日期：2026-03-04*
