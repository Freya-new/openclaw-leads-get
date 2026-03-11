#!/usr/bin/env node
/**
 * 高尔夫线索挖掘 - 采集+评估工作流 v4.1
 * 
 * 只负责采集和评估，输出 JSON 文件
 * 飞书写入由 OpenClaw 调用内置工具完成
 * 
 * 使用方式:
 *   node workflow.js --city=深圳 --type=coach --limit=5
 * 
 * 输出:
 *   /tmp/golf-leads-output.json - 标准输出文件，供 OpenClaw 读取
 */

const { Scraper, CONFIG } = require('./index');
const { calculateScore, generateDiagnosis, generateDM } = require('./lib/scoring');
const fs = require('fs');
const path = require('path');

const OUTPUT_FILE = '/tmp/golf-leads-output.json';
const FEISHU_CONFIG = {
  appToken: 'EuwzbH5T8aoXN7sPNopc8NxRnYf',
  tableId: 'tbl6kJpxDWRSEdr9'
};

// ============== 评估模块 ==============
function evaluate(leads) {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('评估阶段');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const evaluated = leads.map((lead, idx) => {
    const scoreInfo = calculateScore(lead);
    const result = {
      ...lead,
      score: scoreInfo.score,
      rating: scoreInfo.rating,
      diagnosis: generateDiagnosis(lead, scoreInfo),
      dm: generateDM(lead)
    };
    
    const type = lead.type === 'coach' ? '教练' : '场地';
    console.log(`  ${idx + 1}. ${lead.nickname.substring(0, 12).padEnd(12)} | ${lead.city} | ${type} | ${lead.fansCount}粉 | ${scoreInfo.score}分`);
    
    return result;
  });
  
  return evaluated.sort((a, b) => b.score - a.score);
}

function printSummary(evaluated) {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('评估结果汇总');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const high = evaluated.filter(l => l.score >= 80);
  const midHigh = evaluated.filter(l => l.score >= 60 && l.score < 80);
  
  console.log(`  ⭐⭐⭐⭐⭐ 高价值: ${high.length}`);
  console.log(`  ⭐⭐⭐⭐ 中高价值: ${midHigh.length}`);
  
  if (high.length > 0) {
    console.log('\n高价值线索:');
    high.slice(0, 5).forEach((l, i) => {
      console.log(`  ${i + 1}. ${l.nickname} (${l.score}分) - ${l.city}`);
    });
  }
}

// ============== 输出模块 ==============
function saveOutput(evaluated, params) {
  // 转换为飞书格式
  const feishuRecords = evaluated.map(lead => ({
    fields: {
      '高尔夫线索库': lead.nickname || '',
      '小红书号': lead.xhsId || '',
      '昵称': lead.nickname || '',
      'IP属地': lead.city || '',
      '粉丝数': parseInt(lead.fansCount) || 0,
      '个人简介': (lead.intro || '').substring(0, 500),
      '最近3条帖子': (lead.posts || []).slice(0, 3).map(p => p.title || '').join(' | '),
      '帖子POI': (lead.posts || []).filter(p => p.location).map(p => p.location).slice(0, 3).join('、'),
      '帖子内容': (lead.posts || []).slice(0, 5).map(p => `${p.title || ''}（${p.likes || 0}赞）`).join('\n'),
      '用户类型': lead.type === 'coach' ? '高尔夫教练' : (lead.type === 'venue' ? '场地提供方' : '无效线索'),
      '打分': lead.score || 0,
      'AI诊断': lead.diagnosis || '',
      '破冰话术': lead.dm || '',
      '采集时间': Date.now()
    }
  }));
  
  const output = {
    success: true,
    timestamp: Date.now(),
    params: params,
    summary: {
      total: evaluated.length,
      highValue: evaluated.filter(l => l.score >= 80).length,
      midHighValue: evaluated.filter(l => l.score >= 60 && l.score < 80).length
    },
    feishu: {
      appToken: FEISHU_CONFIG.appToken,
      tableId: FEISHU_CONFIG.tableId,
      url: `https://my.feishu.cn/base/${FEISHU_CONFIG.appToken}`
    },
    leads: evaluated,
    feishuRecords: feishuRecords
  };
  
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log(`\n[输出] ${OUTPUT_FILE}`);
  
  return output;
}

// ============== 主函数 ==============
async function main() {
  const args = process.argv.slice(2);
  
  // 解析参数
  const params = {
    cities: ['深圳'],
    types: ['coach'],
    limit: 3
  };
  
  for (const arg of args) {
    if (arg.startsWith('--city=')) params.cities = arg.split('=')[1].split(',');
    else if (arg.startsWith('--type=')) params.types = arg.split('=')[1].split(',');
    else if (arg.startsWith('--limit=')) params.limit = parseInt(arg.split('=')[1]);
    else if (arg === '--help' || arg === '-h') {
      console.log(`
高尔夫线索挖掘系统 v4.1

使用方式:
  node workflow.js [选项]

选项:
  --city=城市       指定城市，多个用逗号分隔 (默认: 深圳)
  --type=类型       指定类型: coach, venue (默认: coach)
  --limit=数量      每个关键词最多采集数量 (默认: 3)
  --help            显示帮助

输出:
  ${OUTPUT_FILE} - 供 OpenClaw 读取并写入飞书
      `);
      process.exit(0);
    }
  }
  
  // 打印启动信息
  console.log('╔══════════════════════════════════╗');
  console.log('║   高尔夫线索挖掘系统 v4.1        ║');
  console.log('╚══════════════════════════════════╝');
  console.log(`\n参数配置:`);
  console.log(`  城市: ${params.cities.join(', ')}`);
  console.log(`  类型: ${params.types.join(', ')}`);
  console.log(`  限制: 每关键词最多 ${params.limit} 条`);
  
  // ========== 阶段1：采集 ==========
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('阶段1: 采集');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const scraper = new Scraper();
  const leads = await scraper.run(params);
  
  if (leads.length === 0) {
    console.log('\n⚠️ 未采集到符合条件的线索');
    
    // 输出空结果
    const output = {
      success: true,
      timestamp: Date.now(),
      params: params,
      summary: { total: 0, highValue: 0, midHighValue: 0 },
      feishu: {
        appToken: FEISHU_CONFIG.appToken,
        tableId: FEISHU_CONFIG.tableId,
        url: `https://my.feishu.cn/base/${FEISHU_CONFIG.appToken}`
      },
      leads: [],
      feishuRecords: []
    };
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
    
    return output;
  }
  
  console.log(`\n采集完成: ${leads.length} 条线索`);
  
  // ========== 阶段2：评估 ==========
  const evaluated = evaluate(leads);
  printSummary(evaluated);
  
  // ========== 阶段3：输出 ==========
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('阶段3: 输出');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const output = saveOutput(evaluated, params);
  
  // ========== 完成 ==========
  console.log('\n═══════════════════════════════════');
  console.log('采集评估完成');
  console.log('═══════════════════════════════════');
  console.log(`  线索数量: ${evaluated.length}`);
  console.log(`  输出文件: ${OUTPUT_FILE}`);
  console.log(`  飞书链接: ${output.feishu.url}`);
  console.log('\n请使用 OpenClaw 写入飞书');
  console.log('═══════════════════════════════════');
  
  return output;
}

// 导出模块
module.exports = {
  main,
  evaluate,
  saveOutput,
  OUTPUT_FILE,
  FEISHU_CONFIG
};

// 命令行入口
if (require.main === module) {
  main().catch(err => {
    console.error('\n执行失败:', err.message);
    
    // 输出错误结果
    const output = {
      success: false,
      error: err.message,
      timestamp: Date.now()
    };
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
    
    process.exit(1);
  });
}
