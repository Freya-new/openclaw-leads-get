/**
 * 去重服务模块
 * 使用本地文件存储已采集的线索
 */

const fs = require('fs');
const path = require('path');

class DedupService {
  constructor(dbPath = './data/leads.db') {
    this.dbPath = dbPath;
    this.cache = new Set();
    this.init();
  }

  init() {
    const dbDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    const cacheFile = this.dbPath.replace('.db', '.json');
    if (fs.existsSync(cacheFile)) {
      const data = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      this.cache = new Set(data);
    }

    console.log('[Dedup] 初始化完成，已缓存:', this.cache.size, '条');
  }

  async exists(xhsId) {
    return this.cache.has(xhsId);
  }

  async save(xhsId) {
    this.cache.add(xhsId);
    this.persist();
  }

  persist() {
    const cacheFile = this.dbPath.replace('.db', '.json');
    fs.writeFileSync(cacheFile, JSON.stringify([...this.cache], null, 2));
  }

  async getStats() {
    return { total: this.cache.size };
  }

  async clear() {
    this.cache.clear();
    this.persist();
  }
}

module.exports = { DedupService };
