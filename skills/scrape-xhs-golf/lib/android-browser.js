/**
 * Android 浏览器自动化模块 (ADB 版本)
 * 通过 ADB 控制 Chrome 浏览器
 */

const { execSync } = require('child_process');
const fs = require('fs');

class AndroidBrowser {
  constructor(options = {}) {
    this.package = options.package || 'com.android.chrome';
    this.debug = options.debug || false;
    this.width = 1080;
    this.height = 2400;
  }

  /**
   * 执行 ADB 命令
   */
  adb(cmd) {
    try {
      const result = execSync(`adb ${cmd}`, { encoding: 'utf8', timeout: 30000 });
      return { success: true, output: result.trim() };
    } catch (error) {
      if (this.debug) console.error('[ADB Error]', error.message);
      return { success: false, error: error.message, output: error.stdout || '' };
    }
  }

  /**
   * 执行 shell 命令
   */
  shell(cmd) {
    return this.adb(`shell ${cmd}`);
  }

  /**
   * 打开 URL
   */
  open(url) {
    console.log(`[Browser] 打开: ${url}`);
    this.shell(`am start -a android.intent.action.VIEW -d "${url}" ${this.package}`);
    return this.sleep(4000);
  }

  /**
   * 截图
   */
  screenshot(filename = '/tmp/screen.png') {
    this.adb('exec-out screencap -p').output;
    execSync(`adb exec-out screencap -p > ${filename}`);
    console.log(`[Browser] 截图: ${filename}`);
    return filename;
  }

  /**
   * 获取 UI 层级
   */
  dumpUI() {
    this.shell('rm -f /sdcard/ui.xml');
    this.shell('uiautomator dump /sdcard/ui.xml');
    this.adb('pull /sdcard/ui.xml /tmp/ui.xml');
    
    if (fs.existsSync('/tmp/ui.xml')) {
      return fs.readFileSync('/tmp/ui.xml', 'utf8');
    }
    return null;
  }

  /**
   * 解析 UI 元素
   */
  parseUI(xml) {
    if (!xml) return [];
    const elements = [];
    const regex = /<node[^>]*text="([^"]*)"[^>]*resource-id="([^"]*)"[^>]*class="([^"]*)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"[^>]*\/>/g;
    
    let match;
    while ((match = regex.exec(xml)) !== null) {
      if (match[1] || match[2]) { // 有文本或 resource-id
        elements.push({
          text: match[1],
          resourceId: match[2],
          className: match[3],
          bounds: {
            left: parseInt(match[4]),
            top: parseInt(match[5]),
            right: parseInt(match[6]),
            bottom: parseInt(match[7])
          },
          centerX: Math.floor((parseInt(match[4]) + parseInt(match[6])) / 2),
          centerY: Math.floor((parseInt(match[5]) + parseInt(match[7])) / 2)
        });
      }
    }
    return elements;
  }

  /**
   * 查找元素
   */
  findElement(options = {}) {
    const xml = this.dumpUI();
    const elements = this.parseUI(xml);
    
    for (const el of elements) {
      if (options.text && el.text && el.text.includes(options.text)) return el;
      if (options.resourceId && el.resourceId && el.resourceId.includes(options.resourceId)) return el;
    }
    return null;
  }

  /**
   * 点击
   */
  tap(x, y) {
    console.log(`[Browser] 点击: (${x}, ${y})`);
    return this.shell(`input tap ${x} ${y}`);
  }

  /**
   * 点击元素
   */
  tapElement(element) {
    return this.tap(element.centerX, element.centerY);
  }

  /**
   * 输入文本
   */
  typeText(text) {
    // Android input 不支持中文，需要使用其他方法
    const encoded = text.replace(/ /g, '%s');
    return this.shell(`input text ${encoded}`);
  }

  /**
   * 滚动
   */
  scroll(direction = 'down', distance = 600) {
    const x = 540;
    const y1 = direction === 'down' ? 1800 : 600;
    const y2 = direction === 'down' ? y1 - distance : y1 + distance;
    
    console.log(`[Browser] 滚动: ${direction}`);
    return this.shell(`input swipe ${x} ${y1} ${x} ${y2} 300`);
  }

  /**
   * 返回
   */
  back() {
    return this.shell('input keyevent KEYCODE_BACK');
  }

  /**
   * 等待
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 获取当前包名
   */
  getCurrentPackage() {
    const result = this.shell('dumpsys window | grep mCurrentFocus');
    if (result.output) {
      const match = result.output.match(/(\w+\.[\w.]+)\/(\w+\.[\w.]+)/);
      return match ? match[1] : null;
    }
    return null;
  }
}

module.exports = { AndroidBrowser };
