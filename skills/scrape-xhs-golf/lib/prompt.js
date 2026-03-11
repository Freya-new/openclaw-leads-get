/**
 * 评估提示词模块
 * 用于生成 GLM5 评估所需的提示词
 */

/**
 * 生成评估提示词
 * @param {Object} leadData 线索数据
 * @returns {string} 评估提示词
 */
function generateEvaluationPrompt(leadData) {
  return `你是一个专业的广告投放顾问，需要评估小红书博主是否适合投放腾讯本地生活广告。

## 博主信息

**小红书号**: ${leadData.xhsId}
**昵称**: ${leadData.nickname}
**IP属地**: ${leadData.ipLocation}
**粉丝数**: ${leadData.followers}
**个人简介**: ${leadData.bioText}

## 最近 ${leadData.postsCount} 条帖子内容

${leadData.postsSummary}

---

## 评估规则

### 步骤一：身份分类
根据简介和帖子内容判断：
- **高尔夫教练**：简介或内容含"教学/招生/课包/USGTF认证/带教/学员/课程"
- **场地提供方**：简介或内容含"球馆/模拟器/包间/团建/门店/场地/预约到店"
- **无效线索**：纯个人打卡、卖服装/球杆微商、赛事官方号、与高尔夫无关

### 步骤二：广告诉求打分（满分100）

**加分项**：
- 简介含强引流特征（v、微信、咨询、预约、私信）：+20分
- 提及"新店开业/试营业/新场地"：+30分
- 多条帖子带本地商圈 POI 定位：+15分
- 近期推"低价体验/体验课/优惠套餐"（9.9、199、299等）：+25分
- 帖子互动数据好（多篇点赞>500）：+10分

**扣分项**：
- 粉丝数 > 3万：-40分（已是网红，不太需要本地广告）
- 最近帖子发布间隔 > 30天：-50分（可能已停业）
- 内容纯个人打卡，无商业属性：-30分

### 步骤三：生成破冰话术

**身份设定**：腾讯广告团队

**话术策略**：
1. 场景赞美：根据帖子内容真诚赞美
2. 身份背书：表明腾讯官方身份
3. 流量红利：说明同城流量机会
4. 低阻力互动：引导回复而非硬推销

**禁词**：买广告、代运营、投放费用、花钱推广

**话术差异化**：
- 场地类：强调"腾讯本地生活/同城团购"
- 教练类：强调"同城线索/精准推流"

---

## 输出格式

请按以下 JSON 格式输出（不要有其他文字）：

\`\`\`json
{
  "xhs_id": "小红书号",
  "user_type": "高尔夫教练|场地提供方|无效线索",
  "is_valid": true或false,
  "ad_intent_score": 数字0-100,
  "reasoning": "评分理由，1-2句话说明关键加分扣分项",
  "draft_dm": "生成的破冰话术，要有针对性"
}
\`\`\`

请开始评估：`;
}

/**
 * 解析评估结果
 * @param {string} response LLM 响应
 * @returns {Object} 解析后的评估结果
 */
function parseEvaluationResponse(response) {
  try {
    // 提取 JSON 块
    const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1]);
    }
    
    // 尝试直接解析
    const jsonStart = response.indexOf('{');
    const jsonEnd = response.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd !== -1) {
      return JSON.parse(response.substring(jsonStart, jsonEnd + 1));
    }
    
    throw new Error('无法解析 JSON');
  } catch (error) {
    console.error('[评估解析失败]', error.message);
    return {
      xhs_id: '',
      user_type: '无效线索',
      is_valid: false,
      ad_intent_score: 0,
      reasoning: '评估解析失败',
      draft_dm: ''
    };
  }
}

module.exports = { generateEvaluationPrompt, parseEvaluationResponse };
