/**
 * 飞书写入模块 v1.0
 * 负责将线索数据写入飞书多维表格
 */

const https = require('https');
const http = require('http');

// 飞书配置
const FEISHU_CONFIG = {
  appId: process.env.FEISHU_APP_ID || 'cli_a92d51a493f91cc5',
  appSecret: process.env.FEISHU_APP_SECRET || 'jvmvsXzuwbeiMyFOQMkqHdtWo6RzQMcJ',
  appToken: process.env.FEISHU_BITABLE_TOKEN || 'EuwzbH5T8aoXN7sPNopc8NxRnYf',
  tableId: process.env.FEISHU_TABLE_ID || 'tbl6kJpxDWRSEdr9'
};

/**
 * 发送 HTTP 请求
 */
function request(url, method, headers, body) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const lib = urlObj.protocol === 'https:' ? https : http;
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    
    const req = lib.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    });
    
    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

/**
 * 获取飞书访问令牌
 */
async function getAccessToken() {
  const url = 'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal';
  
  const response = await request(url, 'POST', {}, {
    app_id: FEISHU_CONFIG.appId,
    app_secret: FEISHU_CONFIG.appSecret
  });
  
  if (response.code !== 0) {
    throw new Error(`获取 token 失败: ${response.msg}`);
  }
  
  return response.tenant_access_token;
}

/**
 * 写入单条记录到飞书多维表格
 */
async function createRecord(accessToken, record) {
  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.tableId}/records`;
  
  const response = await request(url, 'POST', {
    'Authorization': `Bearer ${accessToken}`
  }, {
    fields: record
  });
  
  return response;
}

/**
 * 批量写入记录
 */
async function batchCreateRecords(records) {
  console.log('\n[飞书写入] 开始写入...');
  
  // 获取 token
  const token = await getAccessToken();
  console.log('[飞书写入] 获取 token 成功');
  
  const results = [];
  let success = 0;
  let failed = 0;
  
  for (const record of records) {
    try {
      const response = await createRecord(token, record);
      
      if (response.code === 0) {
        success++;
        console.log(`  ✓ ${record['昵称'] || record['高尔夫线索库']} - 写入成功`);
      } else {
        failed++;
        console.log(`  ✗ ${record['昵称'] || record['高尔夫线索库']} - 失败: ${response.msg}`);
      }
      
      results.push({
        nickname: record['昵称'] || record['高尔夫线索库'],
        success: response.code === 0,
        error: response.msg
      });
      
      // 避免请求过快
      await new Promise(r => setTimeout(r, 200));
      
    } catch (e) {
      failed++;
      console.log(`  ✗ ${record['昵称'] || record['高尔夫线索库']} - 异常: ${e.message}`);
      results.push({
        nickname: record['昵称'] || record['高尔夫线索库'],
        success: false,
        error: e.message
      });
    }
  }
  
  console.log(`\n[飞书写入] 完成: ${success} 成功, ${failed} 失败`);
  
  return { success, failed, results };
}

/**
 * 转换线索数据为飞书字段格式
 */
function convertToFeishuFields(lead) {
  // 用户类型映射
  const typeMap = {
    'coach': '高尔夫教练',
    'venue': '场地提供方',
    'invalid': '无效线索'
  };
  
  // 提取帖子 POI
  const postPois = (lead.posts || [])
    .filter(p => p.location)
    .map(p => p.location)
    .slice(0, 3)
    .join('、');
  
  // 提取帖子内容
  const postContent = (lead.posts || [])
    .slice(0, 5)
    .map(p => `${p.title || ''}（${p.likes || 0}赞）`)
    .join('\n');
  
  return {
    '高尔夫线索库': lead.nickname || '',
    '小红书号': lead.xhsId || '',
    '昵称': lead.nickname || '',
    'IP属地': lead.city || '',
    '粉丝数': parseInt(lead.fansCount) || 0,
    '个人简介': (lead.intro || '').substring(0, 500),
    '最近3条帖子': (lead.posts || [])
      .slice(0, 3)
      .map(p => p.title || '')
      .join(' | '),
    '帖子POI': postPois,
    '帖子内容': postContent,
    '用户类型': typeMap[lead.type] || '高尔夫教练',
    '打分': lead.score || 0,
    'AI诊断': lead.diagnosis || '',
    '破冰话术': lead.dm || '',
    '采集时间': Date.now()
  };
}

module.exports = {
  batchCreateRecords,
  convertToFeishuFields,
  getAccessToken,
  createRecord,
  FEISHU_CONFIG
};
