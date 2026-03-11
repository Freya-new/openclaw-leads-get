/**
 * 反检测工具模块
 * 
 * 避免被小红书检测为异常行为
 */

class AntiDetect {
  constructor(config = {}) {
    this.config = {
      minDelay: 1500,
      maxDelay: 4000,
      scrollVariation: 200,
      tapVariation: 30,
      sessionBreak: 5,
      breakTime: 10000,
      ...config
    };
    
    this.operationCount = 0;
    this.lastOperationTime = Date.now();
  }
  
  /**
   * 随机延迟
   */
  async randomDelay(min, max) {
    const delay = Math.random() * (max - min) + min;
    await this.sleep(delay);
    return delay;
  }
  
  /**
   * 模拟人类操作的延迟
   */
  async humanDelay() {
    const { minDelay, maxDelay } = this.config;
    const delay = await this.randomDelay(minDelay, maxDelay);
    this.operationCount++;
    this.lastOperationTime = Date.now();
    return delay;
  }
  
  /**
   * 添加随机变化
   */
  addVariation(value, variation) {
    return value + Math.floor(Math.random() * variation * 2 - variation);
  }
  
  /**
   * 模拟人类点击
   */
  async humanTap(shell, x, y) {
    const variedX = this.addVariation(x, this.config.tapVariation);
    const variedY = this.addVariation(y, this.config.tapVariation);
    
    shell(`input tap ${variedX} ${variedY}`);
    await this.humanDelay();
    
    return { x: variedX, y: variedY };
  }
  
  /**
   * 模拟人类滑动
   */
  async humanSwipe(shell, x1, y1, x2, y2, duration = 300) {
    const variedY1 = this.addVariation(y1, this.config.scrollVariation);
    const variedY2 = this.addVariation(y2, this.config.scrollVariation);
    
    shell(`input swipe ${x1} ${variedY1} ${x2} ${variedY2} ${duration}`);
    await this.humanDelay();
    
    return { y1: variedY1, y2: variedY2 };
  }
  
  /**
   * 检查是否需要休息
   */
  async checkBreak(count) {
    if (count > 0 && count % this.config.sessionBreak === 0) {
      const breakTime = this.config.breakTime + Math.random() * 5000;
      console.log(`  😴 休息 ${(breakTime / 1000).toFixed(0)}s 避免检测...`);
      await this.sleep(breakTime);
      return true;
    }
    return false;
  }
  
  /**
   * 获取操作统计
   */
  getStats() {
    return {
      operationCount: this.operationCount,
      lastOperationTime: this.lastOperationTime,
      timeSinceLastOp: Date.now() - this.lastOperationTime
    };
  }
  
  /**
   * 重置计数
   */
  reset() {
    this.operationCount = 0;
    this.lastOperationTime = Date.now();
  }
  
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * 检测风险评估
 */
function assessRisk(stats) {
  const risks = [];
  
  // 检查操作频率
  if (stats.operationsPerMinute > 20) {
    risks.push({
      level: 'high',
      message: '操作频率过高，建议降低频率'
    });
  }
  
  // 检查连续操作时间
  if (stats.continuousMinutes > 30) {
    risks.push({
      level: 'medium',
      message: '连续操作时间过长，建议休息'
    });
  }
  
  return risks;
}

/**
 * 生成操作建议
 */
function getRecommendations() {
  return {
    maxUsersPerSession: 10,
    maxSessionsPerDay: 3,
    minIntervalBetweenSessions: 3600000, // 1小时
    recommendedTimes: ['09:00-11:00', '14:00-16:00', '19:00-21:00'],
    avoidTimes: ['00:00-06:00'] // 凌晨避免操作
  };
}

module.exports = {
  AntiDetect,
  assessRisk,
  getRecommendations
};
