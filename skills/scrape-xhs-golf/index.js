#!/usr/bin/env node
/**
 * 高尔夫线索挖掘系统 v3.0
 * 
 * 反检测增强：
 * - 随机休息间隔
 * - 随机"漫无目的"行为
 * - 模拟真实用户浏览模式
 */

const { execSync } = require('child_process');
const fs = require('fs');

// ============== 配置 ==============
const CONFIG = {
  minPosts: 10,
  maxUsersPerKeyword: 3,
  
  // 反检测配置 v3.0
  antiDetect: {
    minDelay: 2000,
    maxDelay: 5000,
    tapVariation: 50,
    scrollVariation: 300,
    
    // 随机休息（不再固定）
    minBreakAfter: 2,        // 最少采集几个后可能休息
    maxBreakAfter: 6,        // 最多采集几个后必须休息
    minBreakTime: 8000,      // 最短休息时间
    maxBreakTime: 25000,     // 最长休息时间
    
    // 随机行为概率
    randomBehaviorChance: 0.3,  // 30%概率触发随机行为
    
    // 随机行为类型
    randomBehaviors: [
      'browse_discover',      // 浏览发现页
      'browse_following',     // 浏览关注页
      'search_random',        // 随机搜索
      'view_random_post',     // 随机看帖子
      'scroll_home',          // 首页滑动
    ],
    
    // 随机搜索词（伪装）
    randomKeywords: [
      '美食', '旅行', '健身', '穿搭', '护肤',
      '摄影', '咖啡', '宠物', '家居', '读书'
    ],
  },
  
  keywords: {
    coach: ['高尔夫教练', '高尔夫教学'],
    venue: ['室内高尔夫', '高尔夫球馆']
  }
};

// ============== 反检测模块 v3.0 ==============
class AntiDetect {
  constructor(config) {
    this.config = config;
    this.opCount = 0;
    this.nextBreakAt = this.randomBreakPoint();
    this.sessionHistory = [];
  }
  
  // 随机休息点
  randomBreakPoint() {
    return Math.floor(Math.random() * (this.config.maxBreakAfter - this.config.minBreakAfter + 1)) 
           + this.config.minBreakAfter;
  }
  
  // 随机延迟
  async delay(min, max) {
    const d = Math.random() * (max - min) + min;
    await this.sleep(d);
  }
  
  async humanDelay() {
    await this.delay(this.config.minDelay, this.config.maxDelay);
    this.opCount++;
  }
  
  // 随机偏移
  vary(value, range) {
    return value + Math.floor(Math.random() * range * 2 - range);
  }
  
  // 检查是否需要休息（随机化）
  async checkBreak(shell) {
    if (this.opCount >= this.nextBreakAt) {
      // 随机休息时间
      const breakTime = this.config.minBreakTime + 
                        Math.random() * (this.config.maxBreakTime - this.config.minBreakTime);
      
      console.log(`[休息 ${Math.round(breakTime/1000)}s]`);
      await this.sleep(breakTime);
      
      // 重置下次休息点
      this.nextBreakAt = this.opCount + this.randomBreakPoint();
      return true;
    }
    return false;
  }
  
  // 随机行为 - 核心功能
  async maybeDoRandomBehavior(shell, dumpUI) {
    if (Math.random() > this.config.randomBehaviorChance) {
      return false;
    }
    
    const behaviors = this.config.randomBehaviors;
    const behavior = behaviors[Math.floor(Math.random() * behaviors.length)];
    
    console.log(`[随机行为: ${behavior}]`);
    this.sessionHistory.push({ type: behavior, time: Date.now() });
    
    switch (behavior) {
      case 'browse_discover':
        await this.browseDiscover(shell, dumpUI);
        break;
      case 'browse_following':
        await this.browseFollowing(shell, dumpUI);
        break;
      case 'search_random':
        await this.searchRandom(shell);
        break;
      case 'view_random_post':
        await this.viewRandomPost(shell, dumpUI);
        break;
      case 'scroll_home':
        await this.scrollHome(shell);
        break;
    }
    
    return true;
  }
  
  // 浏览发现页
  async browseDiscover(shell, dumpUI) {
    // 返回首页
    shell('input keyevent KEYCODE_BACK');
    await this.delay(1000, 2000);
    shell('input keyevent KEYCODE_BACK');
    await this.delay(1500, 2500);
    
    // 点击发现
    shell('input tap 540 2300'); // 发现按钮位置
    await this.delay(2000, 3000);
    
    // 随机滑动几次
    const scrolls = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < scrolls; i++) {
      shell(`input swipe 540 ${this.vary(1800, 100)} 540 ${this.vary(800, 100)} 300`);
      await this.delay(1500, 3000);
      
      // 偶尔点击一个帖子看看
      if (Math.random() > 0.6) {
        shell(`input tap ${this.vary(540, 200)} ${this.vary(1000, 300)}`);
        await this.delay(3000, 5000);
        shell('input keyevent KEYCODE_BACK');
        await this.delay(1000, 2000);
      }
    }
  }
  
  // 浏览关注页
  async browseFollowing(shell, dumpUI) {
    shell('input keyevent KEYCODE_BACK');
    await this.delay(1000, 2000);
    
    // 点击关注
    shell('input tap 900 2300'); // 关注按钮位置
    await this.delay(2000, 3000);
    
    // 随机滑动
    const scrolls = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < scrolls; i++) {
      shell(`input swipe 540 ${this.vary(1800, 100)} 540 ${this.vary(800, 100)} 300`);
      await this.delay(2000, 3500);
    }
  }
  
  // 随机搜索
  async searchRandom(shell) {
    const keywords = this.config.randomKeywords;
    const keyword = keywords[Math.floor(Math.random() * keywords.length)];
    
    shell('input keyevent KEYCODE_BACK');
    await this.delay(1000, 2000);
    
    // 打开搜索
    shell(`am start -a android.intent.action.VIEW -d 'xhsdiscover://search/result?keyword=${encodeURIComponent(keyword)}'`);
    await this.delay(2500, 3500);
    
    // 随机滑动
    const scrolls = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < scrolls; i++) {
      shell(`input swipe 540 ${this.vary(1800, 100)} 540 ${this.vary(800, 100)} 300`);
      await this.delay(1500, 3000);
    }
  }
  
  // 随机看帖子
  async viewRandomPost(shell, dumpUI) {
    // 在当前页面随机点击一个帖子
    const x = this.vary(540, 200);
    const y = this.vary(1000, 400);
    
    shell(`input tap ${x} ${y}`);
    await this.delay(3000, 5000);
    
    // 看一会儿，可能滑动
    if (Math.random() > 0.5) {
      shell(`input swipe 540 ${this.vary(1500, 100)} 540 ${this.vary(600, 100)} 300`);
      await this.delay(2000, 3000);
    }
    
    shell('input keyevent KEYCODE_BACK');
    await this.delay(1000, 2000);
  }
  
  // 首页滑动
  async scrollHome(shell) {
    shell('input keyevent KEYCODE_BACK');
    await this.delay(1000, 2000);
    
    const scrolls = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < scrolls; i++) {
      shell(`input swipe 540 ${this.vary(1800, 100)} 540 ${this.vary(800, 100)} 300`);
      await this.delay(1500, 3000);
    }
  }
  
  sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
}

// ============== 工具函数 ==============
function shell(cmd) {
  try {
    return execSync(`adb shell ${cmd}`, { encoding: 'utf8', timeout: 30000 });
  } catch (e) {
    return e.stdout || '';
  }
}

function dumpUI() {
  try {
    shell('rm -f /sdcard/ui.xml');
    shell('uiautomator dump /sdcard/ui.xml 2>/dev/null');
    execSync('adb pull /sdcard/ui.xml /tmp/ui.xml 2>/dev/null', { timeout: 10000 });
    return fs.existsSync('/tmp/ui.xml') ? fs.readFileSync('/tmp/ui.xml', 'utf8') : '';
  } catch (e) {
    return '';
  }
}

function parseTexts(xml) {
  const texts = [];
  const regex = /text="([^"]+)"/g;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    if (m[1].trim()) texts.push(m[1].trim());
  }
  return texts;
}

function parsePosts(xml) {
  const posts = [];
  const regex = /content-desc="(笔记|视频),([^,]+),[^,]+,(\d+)赞/g;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    posts.push({ type: m[1], title: m[2], likes: parseInt(m[3]) });
  }
  return posts;
}

// ============== 采集器 ==============
class Scraper {
  constructor() {
    this.anti = new AntiDetect(CONFIG.antiDetect);
    this.leads = [];
  }
  
  async search(keyword) {
    shell(`am start -a android.intent.action.VIEW -d 'xhsdiscover://search/result?keyword=${encodeURIComponent(keyword)}'`);
    await this.anti.delay(3000, 4000);
    shell('input tap 270 330');
    await this.anti.humanDelay();
    return dumpUI();
  }
  
  parseUsers(xml) {
    const texts = parseTexts(xml);
    const users = [];
    
    for (let i = 0; i < texts.length - 2; i++) {
      if (texts[i].match(/^粉丝\s*\d+/)) {
        const nickname = texts[i - 1];
        const xhsId = texts[i + 1]?.replace('小红书号：', '');
        if (nickname && !nickname.includes('搜索') && !nickname.includes('全部')) {
          users.push({ nickname, fans: texts[i], xhsId });
        }
      }
    }
    return users;
  }
  
  async collectUser(user, idx) {
    // 可能先做随机行为
    await this.anti.maybeDoRandomBehavior(shell, dumpUI);
    
    // 检查休息
    await this.anti.checkBreak(shell);
    
    // 点击用户
    const y = 500 + idx * 280;
    shell(`input tap ${this.anti.vary(540, 30)} ${this.anti.vary(y, 20)}`);
    await this.anti.delay(2500, 3500);
    
    // 获取信息
    const xml = dumpUI();
    const texts = parseTexts(xml);
    const posts = parsePosts(xml);
    
    let intro = '';
    for (const t of texts) {
      if (t.length > 20 && t.length < 200 && !t.includes('粉丝') && !t.includes('关注')) {
        intro = t;
        break;
      }
    }
    
    // 滚动收集更多帖子
    const allPosts = [...posts];
    const seen = new Set(posts.map(p => p.title));
    
    for (let s = 0; s < 3 && allPosts.length < CONFIG.minPosts + 5; s++) {
      shell(`input swipe 540 ${this.anti.vary(1800, 100)} 540 ${this.anti.vary(800, 100)} 300`);
      await this.anti.humanDelay();
      
      const newXml = dumpUI();
      const newPosts = parsePosts(newXml);
      for (const p of newPosts) {
        if (!seen.has(p.title)) {
          seen.add(p.title);
          allPosts.push(p);
        }
      }
    }
    
    const fansMatch = texts.find(t => t.match(/^\d+粉丝$/));
    const fansCount = fansMatch ? parseInt(fansMatch) : 0;
    
    shell('input keyevent KEYCODE_BACK');
    await this.anti.humanDelay();
    
    if (allPosts.length < CONFIG.minPosts) return null;
    
    return {
      ...user,
      intro,
      fansCount,
      postsCount: allPosts.length,
      posts: allPosts.slice(0, 10)
    };
  }
  
  async run(params) {
    const { cities, types, limit } = params;
    const results = [];
    
    const keywords = [];
    for (const city of cities) {
      for (const type of types) {
        for (const kw of CONFIG.keywords[type] || []) {
          keywords.push({ keyword: `${city}${kw}`, type, city });
        }
      }
    }
    
    console.log(`\n[计划搜索 ${keywords.length} 个关键词]\n`);
    
    for (const { keyword, type, city } of keywords) {
      console.log(`搜索: ${keyword}`);
      
      try {
        const xml = await this.search(keyword);
        const users = this.parseUsers(xml);
        
        console.log(`  发现 ${users.length} 用户`);
        
        let count = 0;
        for (let i = 0; i < users.length && count < limit; i++) {
          const detail = await this.collectUser(users[i], i);
          if (detail) {
            detail.type = type;
            detail.city = city;
            detail.keyword = keyword;
            results.push(detail);
            count++;
            console.log(`  ✓ ${detail.nickname} (${detail.fansCount}粉, ${detail.postsCount}帖)`);
          }
        }
        
        shell('input keyevent KEYCODE_BACK');
        await this.anti.humanDelay();
        
      } catch (e) {
        console.log(`  ✗ 失败: ${e.message}`);
      }
    }
    
    return results;
  }
}

// ============== 主函数 ==============
async function main() {
  const args = process.argv.slice(2);
  const params = {
    cities: ['深圳'],
    types: ['coach'],
    limit: 3
  };
  
  for (const arg of args) {
    if (arg.startsWith('--city=')) params.cities = arg.split('=')[1].split(',');
    if (arg.startsWith('--type=')) params.types = arg.split('=')[1].split(',');
    if (arg.startsWith('--limit=')) params.limit = parseInt(arg.split('=')[1]);
  }
  
  console.log('═══════════════════════════════════');
  console.log('  高尔夫线索挖掘 v3.0');
  console.log('  (随机行为模拟)');
  console.log('═══════════════════════════════════');
  
  const scraper = new Scraper();
  const leads = await scraper.run(params);
  
  const file = `/tmp/leads-${Date.now()}.json`;
  fs.writeFileSync(file, JSON.stringify(leads, null, 2));
  
  console.log('\n═══════════════════════════════════');
  console.log(`完成: ${leads.length} 条线索`);
  console.log(`保存: ${file}`);
  console.log('═══════════════════════════════════');
  
  if (leads.length > 0) {
    console.log('\n线索:');
    leads.forEach((l, i) => {
      console.log(`  ${i+1}. ${l.nickname} | ${l.city} | ${l.fansCount}粉 | ${l.postsCount}帖`);
    });
  }
  
  return { count: leads.length, file };
}

module.exports = { Scraper, AntiDetect, CONFIG };

if (require.main === module) {
  main().catch(console.error);
}
