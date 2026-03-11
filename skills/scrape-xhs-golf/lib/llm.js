/**
 * LLM 客户端模块
 * 使用智谱 GLM-5 API 进行评估
 */

const EVALUATION_PROMPT = `你是一个专业的广告投放顾问，需要评估小红书博主是否适合投放腾讯本地生活广告。

## 输入数据
{{DATA}}

## 评估规则

### 步骤一：身份分类
- 高尔夫教练：简介或内容含"教学/招生/课包/USGTF认证/带教"
- 场地提供方：简介或内容含"球馆/模拟器/包间/团建/门店地址"
- 无效线索：纯个人打卡、卖服装/球杆微商、赛事官方号

### 步骤二：打分（满分100）
加分项：
- 简介含引流特征（v、卫星、咨询、预约）：+20
- 提及新店开业/试营业：+30
- 帖子带本地 POI：+15
- 近期推低价体验：+25

扣分项：
- 粉丝数 > 3万：-40
- 30 天未更新：-50

### 步骤三：生成破冰话术
身份：腾讯广告团队
策略：场景赞美 + 身份背书 + 流量红利 + 低阻力互动
禁词：买广告、代运营、投放费用

## 输出格式（严格 JSON，不要有任何额外文字）
{
  "xhs_id": "string",
  "user_type": "高尔夫教练|场地提供方|无效线索",
  "is_valid": boolean,
  "ad_intent_score": number,
  "reasoning": "string",
  "draft_dm": "string"
}`;

class LLMClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://open.bigmodel.cn/api/paas/v4';
    this.model = 'glm-5';
  }

  /**
   * 评估线索
   * @param {Object} leadData 线索数据
   * @returns {Promise<Object>} 评估结果
   */
  async evaluate(leadData) {
    const prompt = EVALUATION_PROMPT.replace('{{DATA}}', JSON.stringify(leadData, null, 2));

    try {
      const response = await this.call(prompt);
      const result = JSON.parse(response);

      return {
        xhsId: result.xhs_id,
        userType: result.user_type,
        isValid: result.is_valid,
        adIntentScore: result.ad_intent_score,
        reasoning: result.reasoning,
        draftDm: result.draft_dm
      };
    } catch (error) {
      console.error('[LLM] 评估失败:', error);
      
      // 返回默认值
      return {
        xhsId: leadData.xhsId,
        userType: '无效线索',
        isValid: false,
        adIntentScore: 0,
        reasoning: '评估失败',
        draftDm: ''
      };
    }
  }

  /**
   * 调用智谱 GLM API
   * @param {string} prompt 提示词
   * @returns {Promise<string>} 响应文本
   */
  async call(prompt) {
    const body = {
      model: this.model,
      messages: [
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 1000
    };

    console.log('[LLM] 调用智谱 GLM-5 API...');

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`API 错误: ${response.status}`);
    }

    const data = await response.json();
    
    // 提取 JSON 内容
    let content = data.choices[0].message.content;
    
    // 移除可能的 markdown 代码块标记
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    return content;
  }

  /**
   * 批量评估
   */
  async batchEvaluate(leads) {
    const results = [];
    for (const lead of leads) {
      const result = await this.evaluate(lead);
      results.push(result);
      // 避免 API 限流
      await new Promise(r => setTimeout(r, 500));
    }
    return results;
  }
}

module.exports = { LLMClient, EVALUATION_PROMPT };
