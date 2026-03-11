/**
 * 线索评分模块 v1.0
 * 
 * 评分规则：
 * - 粉丝数：0-100 → 15分，100-1000 → 12分，1000-1万 → 8分
 * - 专业资质：+10分
 * - 简介引流：+10分
 * - 帖子数量：≥10 → 10分
 * - 本地内容：+10分
 * - 商业意图：+10分
 * - 差异化优势：+10分
 */

/**
 * 计算线索得分
 */
function calculateScore(lead) {
  let score = 0;
  const reasons = [];
  
  // 1. 粉丝数评分（满分15分）
  const fansNum = parseInt(lead.fansCount) || parseInt(lead.fans?.replace(/[^0-9]/g, '')) || 0;
  
  if (fansNum < 100) {
    score += 15;
    reasons.push(`粉丝${fansNum}（刚起步，获客需求强）`);
  } else if (fansNum < 1000) {
    score += 12;
    reasons.push(`粉丝${fansNum}（有基础，成长期）`);
  } else if (fansNum < 10000) {
    score += 8;
    reasons.push(`粉丝${fansNum}（有规模）`);
  } else {
    score += 0;
    reasons.push(`粉丝${fansNum}（大号，不适合）`);
  }
  
  // 2. 专业资质（满分10分）
  const intro = lead.intro || '';
  const certPatterns = ['认证', 'PGA', '中高协', '教练员', 'CPGA', 'EGTF', 'TPI', '专业'];
  
  for (const pattern of certPatterns) {
    if (intro.includes(pattern)) {
      score += 10;
      reasons.push('有专业资质认证');
      break;
    }
  }
  
  // 3. 简介引流（满分10分）
  if (intro.match(/微信|v|卫星|咨询|预约|报名|联系|私信/)) {
    score += 10;
    reasons.push('简介有引流特征');
  }
  
  // 4. 帖子数量（满分10分）
  const postsCount = lead.postsCount || lead.posts?.length || 0;
  if (postsCount >= 10) {
    score += 10;
  } else if (postsCount >= 5) {
    score += 5;
    reasons.push(`帖子${postsCount}条`);
  }
  
  // 5. 本地内容（满分10分）
  const posts = lead.posts || [];
  const cityPatterns = ['广州', '深圳', '北京', '上海', '东莞', '佛山', '南山', '福田', '闵行', '浦东'];
  
  for (const post of posts) {
    for (const city of cityPatterns) {
      if (post.title?.includes(city) || post.location?.includes(city)) {
        score += 10;
        reasons.push('有本地内容');
        break;
      }
    }
    if (reasons.includes('有本地内容')) break;
  }
  
  // 6. 商业潜力（满分10分）
  const commercialPatterns = ['教学', '招生', '课程', '体验', '培训', '报名', '约课'];
  
  for (const pattern of commercialPatterns) {
    if (intro.includes(pattern)) {
      score += 10;
      reasons.push('有明显商业意图');
      break;
    }
  }
  
  // 7. 差异化优势（满分10分）
  const diffPatterns = ['PGA', '国际', '专业', '私教', '青少年', '体能', '韩国', '香港'];
  
  for (const pattern of diffPatterns) {
    if (intro.includes(pattern)) {
      score += 10;
      reasons.push('有差异化优势');
      break;
    }
  }
  
  // 确保分数在 0-100 范围
  score = Math.max(0, Math.min(100, score));
  
  // 评级
  let rating = '';
  if (score >= 80) rating = '⭐⭐⭐⭐⭐ 高价值';
  else if (score >= 60) rating = '⭐⭐⭐⭐ 中高价值';
  else if (score >= 40) rating = '⭐⭐⭐ 中等价值';
  else if (score >= 20) rating = '⭐⭐ 低价值';
  else rating = '⭐ 无效';
  
  return { score, rating, reasons };
}

/**
 * 生成 AI 诊断
 */
function generateDiagnosis(lead, scoreInfo) {
  const { score } = scoreInfo;
  
  let diagnosis = `${lead.nickname}：`;
  
  // 粉丝分析
  const fansNum = parseInt(lead.fansCount) || 0;
  if (fansNum < 50) {
    diagnosis += `粉丝仅${fansNum}，小红书刚起步，急需线上获客渠道。`;
  } else if (fansNum < 500) {
    diagnosis += `粉丝${fansNum}，处于成长期，有获客需求。`;
  } else if (fansNum < 5000) {
    diagnosis += `粉丝${fansNum}，有一定规模。`;
  } else {
    diagnosis += `粉丝${fansNum}，已有较大流量。`;
  }
  
  // 资质分析
  const intro = lead.intro || '';
  if (intro.includes('PGA')) {
    diagnosis += `PGA认证教练，资质稀缺，溢价空间大。`;
  } else if (intro.includes('中高协')) {
    diagnosis += `中高协认证，专业背书强。`;
  } else if (intro.includes('TPI')) {
    diagnosis += `TPI体能认证，差异化优势明显。`;
  }
  
  // 商业建议
  if (score >= 70) {
    diagnosis += `适合投放腾讯本地生活广告，建议推广${lead.type === 'coach' ? '教学课程' : '体验套餐'}。`;
  } else if (score >= 50) {
    diagnosis += `可尝试投放，需培育内容后再推广。`;
  } else {
    diagnosis += `暂不推荐投放。`;
  }
  
  return diagnosis;
}

/**
 * 生成破冰话术
 */
function generateDM(lead) {
  const isCoach = lead.type === 'coach';
  const name = lead.nickname.replace(/【.*?】/g, '').replace(/[~·]/g, '').substring(0, 10);
  const city = lead.city || lead.keyword?.replace(/高尔夫.*/, '') || '您所在城市';
  
  if (isCoach) {
    // 教练类话术
    const intro = lead.intro || '';
    
    if (intro.includes('PGA')) {
      return `${name}教练好！看到您是PGA认证教练，这个资质非常稀缺，专业度很高！我是腾讯广告这边的，目前对${city}同城的高端高尔夫教学有精准流量扶持，能帮您触达附近想学球的高净值人群。想问下您近期有考虑扩大知名度、多接点学员吗？`;
    }
    
    if (intro.includes('青少年') || intro.includes('国际学校')) {
      return `${name}教练好！看到您专注青少年高尔夫教学，专业度很高！我是腾讯广告这边的，目前对${city}同城的青少年培训有精准流量扶持，能帮您触达附近想让孩子学球的家长。想问下您近期有考虑扩大招生吗？`;
    }
    
    if (intro.includes('TPI') || intro.includes('体能')) {
      return `${name}教练好！看到您是TPI认证的体能教练，体能+技术结合的教学方式很有特色！我是腾讯广告这边的，目前对${city}同城的高尔夫教学有精准流量扶持。想问下您近期有考虑扩大招生吗？`;
    }
    
    if (intro.includes('中高协')) {
      return `${name}教练好！看到您是中高协认证教练，专业背书很强！我是腾讯广告这边的，目前对${city}同城的高尔夫教学有精准流量扶持，能帮您触达附近想学球的用户。想问下您最近有考虑多接点本地学员吗？`;
    }
    
    return `${name}教练好！看了您的内容，专业度很高！我是腾讯广告这边的，目前腾讯对${city}同城的高尔夫教学有精准的流量扶持，能帮您触达附近想学球的用户。想问下您最近有考虑多接点本地学员吗？`;
  }
  
  // 场地类话术
  return `您好！看到您的室内高尔夫馆配置很专业！我是腾讯广告这边的，目前对${city}同城的休闲娱乐场所有精准流量扶持，能帮您触达附近想体验高尔夫的用户。想问下近期有考虑推团购或体验套餐吗？`;
}

module.exports = { calculateScore, generateDiagnosis, generateDM };
