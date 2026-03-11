/**
 * 飞书客户端模块
 * 负责多维表格写入和消息通知
 */

class FeishuClient {
  constructor(config) {
    this.appId = config.appId;
    this.appSecret = config.appSecret;
    this.bitableToken = config.bitableToken;
    this.tableId = config.tableId;
    this.accessToken = null;
  }

  /**
   * 创建记录
   * @param {Object} record 记录数据
   */
  async createRecord(record) {
    // 字段映射
    const fields = {
      '小红书号': record.xhsId,
      '昵称': record.nickname,
      '链接': { link: record.profileUrl, text: '查看主页' },
      '用户类型': record.userType,
      '广告诉求得分': record.adScore,
      'AI诊断分析': record.reasoning,
      'AI破冰话术': record.draftDm,
      'IP属地': record.ipLocation,
      '粉丝数': record.followers,
      '个人简介': record.bioText,
      '帖子POI': record.postLocation || '',
      '最近帖子': record.recentTitles || '',
      '执行状态': record.execStatus || '待发送',
      '备注': record.notes || '',
      '创建时间': Date.now()
    };

    console.log('[Feishu] 创建记录:', record.nickname);

    // 实际调用由 OpenClaw feishu_bitable_create_record 工具完成
    return { success: true, fields };
  }

  /**
   * 批量创建记录
   */
  async batchCreateRecords(records) {
    const results = [];
    for (const record of records) {
      const result = await this.createRecord(record);
      results.push(result);
      await new Promise(r => setTimeout(r, 200));
    }
    return results;
  }
}

module.exports = { FeishuClient };
