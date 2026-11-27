/**
 * 魅影神捕 · 人物关系图谱数据层（无后端，纯前端演示）
 *
 * 数据来源：
 *   1. cases.js 的 persons / clues  —— 自动生成案件节点、人物节点、人物-案件关系
 *   2. caseIntel.js 的内部线报      —— 人工整理成疑凶档案、关键物证
 *   3. 线索里互相提到的物件          —— 人工整理成跨案关联
 *
 * 后端就绪后可换成 GET /api/graph/persons，保持 buildGraph() 的返回结构即可，
 * 视图层（RelationsView.vue）不用改。
 */
import { CASES } from './cases'

/** 节点类型与显示样式 */
export const NODE_TYPES = {
  case: { label: '案件', color: '#d8b06a' },
  detective: { label: '神捕司', color: '#8fb3d9' },
  victim: { label: '死者 / 失踪者', color: '#d97a7a' },
  suspect: { label: '疑凶', color: '#e0564c' },
  person: { label: '关联人', color: '#9db5a4' },
  org: { label: '官署', color: '#a89bc4' },
  evidence: { label: '关键物证', color: '#b98cc9' }
}

/** 人物身份补充说明（key 为去掉空格的姓名） */
export const PERSON_NOTES = {
  黎青阳: '神捕司主理，惯从物证细处入手。落花坞金线、运河白骨皆由其定案。',
  白珍珠: '协办神捕，擅验银楼款识与旧账。',
  严三火: '随行仵作，验骨辨毒第一把好手。',
  裴无咎: '主理神捕，青石镇孩童案、上元灯市案两案主办。',
  沈砚: '主理神捕，皮影案与漕船沉银案的主办人。',
  苏九娘: '主理神捕，临安柳府画皮新娘案主办。',
  柳影双: '「影双班」班主。三起命案的皮影人偶，刻的是与他亡弟相似的脸。',
  盲叟七弦: '操影师，双目失明，却能唱出死者生前最爱的一句戏文。',
  洛夫人: '落花坞坞主。五名女子皆在坞内失踪，坞中水底只捞得出花种空壳。',
  瞎眼阿婆: '青石镇糖人摊主。七名孩童失踪夜，糖摊都多卖出七份麦芽糖。',
  老倔: '青石镇值夜更夫，坚称「灯灭之后，街上无人」。',
  鱼老四: '芦花渡渔头，三具白骨皆由其最先捞起。',
  崔浥: '大理寺少卿，上元灯市案卷宗被压下时，正是其任上。',
  韩暨: '钦差大臣，奉旨督办漕船沉银案，到淮安第一句话是「先别捞第二艘」。'
}

/**
 * 人物基本档案 —— 籍贯 / 现居 / 营生 / 年龄 / 体貌特征
 * key 与 PERSON_NOTES 一致（去掉空格的姓名），疑凶通过下方映射复用。
 */
export const PERSON_PROFILES = {
  黎青阳: {
    origin: '江南 · 黎氏望族', residence: '京城 · 神捕司总衙西侧官舍',
    occupation: '神捕司主理神捕，专司疑难命案', age: '三十有二',
    traits: ['常着青袍，袖口磨得发白', '验物必先以指尖试其温度', '不喜宴饮，案牍旁常备冷茶']
  },
  白珍珠: {
    origin: '江南 · 商户之家', residence: '京城 · 神捕司女官厢房',
    occupation: '协办神捕，擅辨银钱款识与旧账', age: '二十有八',
    traits: ['惯戴一对珍珠耳坠，故得此名', '记性极好，能背三年旧账']
  },
  严三火: {
    origin: '岭南 · 仵作世家', residence: '京城 · 神捕司验尸房后院',
    occupation: '随行仵作，司验骨辨毒', age: '四十有五',
    traits: ['指节常年被药汁染成微黄', '验尸前必先焚一炷香']
  },
  洛夫人: {
    origin: '云梦泽 · 水乡', residence: '云梦泽 · 落花坞坞主宅',
    occupation: '落花坞坞主，掌一坞莲田与水路', age: '年过四旬',
    traits: ['终日素纱蒙面', '坞中人只闻其声，不见其面']
  },
  鱼老四: {
    origin: '运河 · 芦花渡', residence: '芦花渡 · 渡口渔棚',
    occupation: '渔头，领渡上十余户渔家', age: '五十有六',
    traits: ['左腿有旧伤，走路微跛', '三具白骨都是他头一个捞起']
  },
  钱有禄: {
    origin: '幽州 · 明德街', residence: '幽州 · 明德号当铺后院',
    occupation: '明德号朝奉，掌鉴定与收发', age: '殁年四十',
    traits: ['七窍无血，双目圆睁', '右手死死攥着黑漆匣盖']
  },
  货郎阿满爹: {
    origin: '青石镇', residence: '青石镇 · 长街东口',
    occupation: '走街货郎，贩针线糖饼', age: '三十有八',
    traits: ['儿子失踪后夜夜守在长街', '担上的拨浪鼓再没响过']
  },
  老倔: {
    origin: '青石镇', residence: '青石镇 · 镇北更房',
    occupation: '值夜更夫，负责三镇打更', age: '六十有一',
    traits: ['性子执拗，认死理', '坚称「灯灭之后，街上无人」']
  },
  瞎眼阿婆: {
    origin: '青石镇', residence: '青石镇 · 长街西巷糖摊',
    occupation: '糖人摊主，卖麦芽糖与糖人', age: '年近七旬',
    traits: ['双目虽盲，糖人捏得比谁都准', '七名孩童失踪夜，糖摊都多卖七份麦芽糖']
  },
  裴无咎: {
    origin: '京城 · 裴氏', residence: '京城 · 神捕司总衙',
    occupation: '神捕司主理神捕', age: '三十有五',
    traits: ['佩一柄无咎刀，从不离身', '办案期间不饮酒']
  },
  柳影双: {
    origin: '江南 · 梨园世家', residence: '随班而行 · 近运河戏台',
    occupation: '影双班班主，掌十二副皮影', age: '四十有二',
    traits: ['左手小指缺一节', '三枚人偶刻着与他亡弟相似的脸']
  },
  盲叟七弦: {
    origin: '江南', residence: '影双班戏箱旁 · 随班而行',
    occupation: '操影师，幕后代唱代演', age: '五十有九',
    traits: ['双目失明，耳力极聪', '能唱出死者生前最爱的一句戏文']
  },
  曹万三: {
    origin: '淮安', residence: '淮安 · 盐商宅第',
    occupation: '盐商，淮安码头一霸', age: '殁年四十有八',
    traits: ['死于心口一刀', '尸身端正摆着一枚皮影人偶']
  },
  沈砚: {
    origin: '京城', residence: '京城 · 神捕司总衙东厢',
    occupation: '神捕司主理神捕，曾协办漕案', age: '三十有三',
    traits: ['惯用左手执笔', '案卷边角常写一个小「砚」字']
  },
  卖灯人阿罗: {
    origin: '长安', residence: '长安 · 上元灯市灯车',
    occupation: '卖灯人，自制花灯为生', age: '殁年三十',
    traits: ['掌心攥着半枚铜钱', '颈上无痕、无伤、无毒']
  },
  无名氏: {
    origin: '长安', residence: '长安 · 城楼值房',
    occupation: '守楼老兵，夜守城楼长明灯', age: '年近六旬',
    traits: ['姓名已不可考，卷中只称无名氏', '灯影第二人身形与其笔录吻合']
  },
  崔浥: {
    origin: '京城 · 崔氏', residence: '京城 · 大理寺官邸',
    occupation: '大理寺少卿，掌刑狱复核', age: '四十有七',
    traits: ['上元灯市案卷宗正是其任上压下', '为官谨慎，极少具名']
  },
  柳眉儿: {
    origin: '临安', residence: '临安 · 柳府闺阁',
    occupation: '柳府小姐，待嫁新娘', age: '二八',
    traits: ['嫁衣挂在架上，人却不见了', '衣领内衬现绣字「镜中人不是我」']
  },
  小螺: {
    origin: '临安', residence: '临安 · 柳府下房',
    occupation: '柳眉儿陪嫁丫鬟', age: '十有六',
    traits: ['最早听见闺房里的梳头声', '吓得不敢报信']
  },
  临安盐商之子周敬之: {
    origin: '临安 · 周家', residence: '临安 · 周府',
    occupation: '盐商之子，未袭业', age: '二十有三',
    traits: ['聘礼玉镯刻的是亡姐八字', '花轿里始终未与人交一言']
  },
  苏九娘: {
    origin: '临安', residence: '临安 · 神捕司分司',
    occupation: '神捕司主理神捕', age: '三十有一',
    traits: ['惯用银针验毒', '喜着男装办案']
  },
  抄书吏陆文安: {
    origin: '翰林书院', residence: '翰林书院 · 斋房',
    occupation: '抄书吏，掌誊录典籍', age: '三十有九',
    traits: ['七夜对镜低语', '末句「这回换你在里头」']
  },
  周昀: {
    origin: '翰林书院', residence: '翰林书院 · 同斋',
    occupation: '同斋书生，备考科举', age: '二十有五',
    traits: ['连闻七夜对镜低语', '最先发现陆文安没有来点卯']
  },
  斋夫老褚: {
    origin: '翰林书院', residence: '翰林书院 · 斋夫房',
    occupation: '斋夫，守夜打更', age: '五十有四',
    traits: ['寅时见镜中白影，一炷香后隐去', '记得陆文安低语的末一句']
  },
  司天监: {
    origin: '京城', residence: '京城 · 司天监官署',
    occupation: '掌天文历法与密档封存', age: '官署 · 无年岁',
    traits: ['卷首批「勿拭此镜」', '铜镜由专人昼夜看守']
  },
  何十二: {
    origin: '淮安 · 漕运世家', residence: '淮安 · 漕运司把总府',
    occupation: '漕运把总，掌河运治安', age: '四十有三',
    traits: ['沉船当夜不在船上', '枷上「漕」字封条出自其司']
  },
  水生等十三人: {
    origin: '沿河各县', residence: '淮安 · 河湾渡口工棚',
    occupation: '漕船船工', age: '不一',
    traits: ['十三人获救，两人却报不出住址', '户籍底档均系伪造']
  },
  韩暨: {
    origin: '京城 · 韩氏', residence: '京城 · 钦差府（驻淮安行辕）',
    occupation: '钦差大臣，奉旨督办漕案', age: '五十有二',
    traits: ['抵淮安首句「先别捞第二艘」', '行事果决，不徇情面']
  },
  /* ── 以下为疑凶代号档案 ── */
  城西绣坊哑女: {
    origin: '青石镇 · 城西', residence: '城西绣坊后院',
    occupation: '绣坊绣娘，专职描花样', age: '二十有二',
    traits: ['不能言语，以手势与人交谈', '青丝与布老虎针脚里的那一缕吻合']
  },
  镜中人: {
    origin: '来历不明', residence: '翰林书院 · 斋房铜镜中',
    occupation: '不明，疑为旧年的陆文安', age: '不可考',
    traits: ['寅时准时现于镜中，一炷香后隐去', '镜面尘上常有新指痕']
  },
  匣中取物者: {
    origin: '来历不明', residence: '行踪不定 · 出没明德街',
    occupation: '不明，疑与明德号旧主有关', age: '不可考',
    traits: ['每验一次尸，匣中便多出死者生前之物', '匣盖自内顶开，锁孔完好']
  },
  官造金线之主: {
    origin: '疑出内廷织造', residence: '行踪不明 · 疑在宫禁',
    occupation: '不明，疑为官造料子的经手人', age: '不可考',
    traits: ['遗下官造金线一缕', '五名死者指痕皆朝同一方向']
  },
  撕账册者: {
    origin: '疑出沈记银楼旧人', residence: '行踪不明 · 疑在芦花渡一带',
    occupation: '不明，疑为当年银楼账房', age: '不可考',
    traits: ['撕去沈记银楼旧账末页', '沉船船板上刻着「沈」字号']
  }
}

/** 疑凶代号 → 人物档案 key（复用实名人物档案） */
const SUSPECT_PROFILE_KEYS = {
  'sus-101': '城西绣坊哑女',
  'sus-102': '柳影双',
  'sus-103': '无名氏',
  'sus-104': '临安盐商之子周敬之',
  'sus-105': '镜中人',
  'sus-106': '水生等十三人',
  'sus-107': '匣中取物者',
  'sus-108': '官造金线之主',
  'sus-109': '撕账册者'
}

/**
 * 疑凶档案 —— 每张卷宗里"最值得追问的人"
 * status: 布控中 / 待提审 / 疑点指向 / 已封卷
 */
export const SUSPECT_DOSSIERS = [
  {
    id: 'sus-101', caseId: 101, name: '城西绣坊哑女', status: '布控中',
    summary: '布老虎针脚里那缕青丝，比对结果指向城西绣坊一名哑女；三夜糖摊多卖出的七份麦芽糖，供货渠道也指向同一条线。',
    evidence: ['布老虎里的青丝', '七份麦芽糖'],
    related: ['瞎眼阿婆（糖摊供货链）', '货郎 阿满爹（报案人）']
  },
  {
    id: 'sus-102', caseId: 102, name: '班主 柳影双', status: '待提审',
    summary: '三枚死者身边的皮影人偶刻着同一张脸，与班主亡弟相似；十二副皮影却副副完好，「提刀人」从不在箱中。',
    evidence: ['同脸皮影人偶', '空太师椅'],
    related: ['盲叟 七弦（操影师）', '三年前沉船案（空椅原案）']
  },
  {
    id: 'sus-103', caseId: 103, name: '守楼老兵', status: '待提审',
    summary: '灯影里「站着两个人」，那第二人的身形，与守楼老兵的笔录吻合；长明灯多亮的半个时辰，恰好够他从灯市走回皇城。',
    evidence: ['半枚铜钱', '宫内灯笼坊红绳结'],
    related: ['卖灯人 阿罗（死者）', '崔 浥（大理寺压卷）']
  },
  {
    id: 'sus-104', caseId: 104, name: '周敬之', status: '疑点指向',
    summary: '周家聘礼里那对玉镯，镯身刻的生辰八字不是柳眉儿的，而是周敬之亡姐的；花轿里的「新娘」始终未与人交一言。',
    evidence: ['刻错八字的玉镯', '碎铜镜背面的「归」字'],
    related: ['柳眉儿（失踪者）', '小 螺（陪嫁丫鬟）']
  },
  {
    id: 'sus-105', caseId: 105, name: '镜中人', status: '已封卷',
    summary: '守夜人记得陆文安七夜低语的最后一句是「这回换你在里头」。镜里白影每日寅时准时出现一炷香，人却再没来点过卯。',
    evidence: ['宫造双面镜', '镜面尘上新指痕'],
    related: ['抄书吏 陆文安（失踪者）', '司天监（封卷衙门）']
  },
  {
    id: 'sus-106', caseId: 106, name: '幸存船工（二人）', status: '疑点指向',
    summary: '十三名获救船工中，两人的家住址是空的，户籍底档均系伪造；浸过桐油的稻壳，要先在岸上备好才有七日不涨之理。',
    evidence: ['戴枷骸骨', '浸桐油稻壳'],
    related: ['何 十二（漕运把总）', '韩 暨（钦差督办）']
  },
  {
    id: 'sus-107', caseId: 107, name: '匣中取物者', status: '布控中',
    summary: '匣底小字「明德高悬，取一还三」；每验一次尸，匣中便多出死者生前之物。锁孔完好，匣盖却是从里面顶开的。',
    evidence: ['黑漆木匣', '当票底根末笔（一面铜镜）'],
    related: ['钱有禄（当铺朝奉 · 殁）', '司天监铁柜']
  },
  {
    id: 'sus-108', caseId: 108, name: '官造金线之主', status: '布控中',
    summary: '第五具尸体指缝里的一缕金线，是官造的料子，不属于任何死者；五名女子的指痕都朝同一方向，像在拖拽什么重物。',
    evidence: ['官造金线', '吸血紫花'],
    related: ['洛 夫人（落花坞坞主）', '严三火（验花辨种）']
  },
  {
    id: 'sus-109', caseId: 109, name: '撕账册者', status: '待复核',
    summary: '沈记银楼二十年前只打过三枚长命锁，买主是同一女子；账册最后一页被人撕去，沉船船板上也刻着「沈」字号。',
    evidence: ['三枚长命锁', '沈字号沉船'],
    related: ['鱼老四（渔头）', '沈家弃妇（二十年前投河）']
  }
]

/** 关键物证：连接案件与疑凶，也让跨案关联有迹可循 */
export const EVIDENCES = [
  { id: 'ev-qingsi', name: '青丝', caseId: 101, desc: '缝在布老虎针脚里，不属于任何失踪孩童，比对指向城西绣坊哑女。', suspects: ['sus-101'] },
  { id: 'ev-piying', name: '同脸皮影', caseId: 102, desc: '三枚人偶取自同一头白牛，刻的是同一张脸——与班主亡弟相似。', suspects: ['sus-102'] },
  { id: 'ev-tongqian', name: '半枚铜钱', caseId: 103, desc: '断口对得上三年前御灯失窃案的赃物钱，另半枚用宫内灯笼坊的结系着。', suspects: ['sus-103'] },
  { id: 'ev-yuzhuo', name: '错八字玉镯', caseId: 104, desc: '周家聘礼的玉镯，刻的是周敬之亡姐的生辰八字。', suspects: ['sus-104'] },
  { id: 'ev-tongjing', name: '宫造双面镜', caseId: 105, desc: '寻常书吏不该有此物；镜面尘上曾有指痕，有人隔三差五来擦过。', suspects: ['sus-105'] },
  { id: 'ev-daoke', name: '戴枷骸骨', caseId: 106, desc: '枷上封条写着一个「漕」字，漕运司刑枷三年内只上过一回锁。', suspects: ['sus-106'] },
  { id: 'ev-muxia', name: '黑漆木匣', caseId: 107, desc: '匣底刻「明德高悬，取一还三」，锁孔完好却从里面顶开。', suspects: ['sus-107'] },
  { id: 'ev-jinxian', name: '官造金线', caseId: 108, desc: '第五具尸体指缝里的金线，是官造料子，与落花坞的紫花同为疑点。', suspects: ['sus-108'] },
  { id: 'ev-changsuo', name: '长命锁', caseId: 109, desc: '三枚银料同炉同批，内侧各有极小的「沈」字戳，锁底刻名却不同。', suspects: ['sus-109'] }
]

/** 跨案关联：线索里互相点到的物件 */
export const CROSS_LINKS = [
  { a: 107, b: 105, reason: '铜镜 —— 魔匣案当票底根最后一笔当的是一面铜镜；镜中魅影案的镜子是宫造双面镜。' },
  { a: 102, b: 106, reason: '沉船 —— 皮影案那把空太师椅是三年前沉船案的原告席；漕船沉银案正是一桩沉船。' },
  { a: 103, b: 105, reason: '宫造器物 —— 灯市案的半枚铜钱系着宫内灯笼坊的结；镜中案的铜镜也是宫造。' },
  { a: 108, b: 109, reason: '水域浮尸 —— 落花坞与芦花渡皆为水乡，死者都与水底沉物有关。' },
  { a: 101, b: 104, reason: '女子失踪 —— 孩童案与画皮新娘案都留下随身物件，现场整齐得不似掳走。' },
  { a: 104, b: 105, reason: '镜 —— 柳府新房铜镜碎裂且錾「归」字；翰林书院铜镜蒙尘，寅时现白影。' }
]

function inferType(role, name) {
  if (/司天监|大理寺|神捕司/.test(name)) return 'org'
  if (/殁|死者|失踪者|遇害/.test(role)) return 'victim'
  if (/神捕|仵作|钦差|封卷|少卿/.test(role)) return 'detective'
  return 'person'
}

/** 图上显示用的短名 */
function shortLabel(label) {
  const cleaned = String(label).replace(/\s+/g, ' ').trim()
  return cleaned.length > 8 ? cleaned.slice(0, 8) + '…' : cleaned
}

/** 构建整张图谱：节点 + 边 */
export function buildGraph() {
  const nodes = []
  const links = []
  const byId = new Map()

  function addNode(node) {
    if (byId.has(node.id)) return byId.get(node.id)
    const full = { short: shortLabel(node.label), ...node }
    nodes.push(full)
    byId.set(full.id, full)
    return full
  }
  function addLink(source, target, rel, kind) {
    if (!source || !target || source === target) return
    if (links.some((l) => l.source === source && l.target === target && l.rel === rel)) return
    links.push({ id: `${source}->${target}:${rel}`, source, target, rel, kind })
  }

  // 案件节点
  CASES.forEach((c) => {
    addNode({
      id: `case-${c.id}`, type: 'case', label: c.title, caseId: c.id,
      desc: c.desc, place: c.place, status: c.status, reward: c.reward,
      summary: c.summary, no: c.no, date: c.date,
      timeline: c.timeline, caseClues: c.clues
    })
  })

  // 人物节点：同名合并（如黎青阳跨三案）
  CASES.forEach((c) => {
    c.persons.forEach((p) => {
      const key = p.name.replace(/\s/g, '')
      const node = addNode({
        id: `p-${key}`, type: inferType(p.role, p.name), label: p.name,
        roles: [], cases: [], notes: PERSON_NOTES[key] || '',
        profile: PERSON_PROFILES[key] || null
      })
      if (!node.roles.includes(p.role)) node.roles.push(p.role)
      if (!node.cases.includes(c.id)) node.cases.push(c.id)
      addLink(node.id, `case-${c.id}`, p.role, 'case-person')
    })
  })

  // 疑凶节点 + 疑凶→案件
  SUSPECT_DOSSIERS.forEach((s) => {
    addNode({
      id: s.id, type: 'suspect', label: s.name, caseId: s.caseId,
      status: s.status, summary: s.summary, evidence: s.evidence, related: s.related,
      profile: PERSON_PROFILES[SUSPECT_PROFILE_KEYS[s.id]] || null
    })
    addLink(s.id, `case-${s.caseId}`, '重点嫌疑', 'suspect-case')
  })

  // 物证节点 + 物证→案件 / 物证→疑凶
  EVIDENCES.forEach((e) => {
    addNode({
      id: e.id, type: 'evidence', label: e.name, caseId: e.caseId, desc: e.desc
    })
    addLink(e.id, `case-${e.caseId}`, '关键物证', 'evidence-case')
    e.suspects.forEach((sid) => addLink(e.id, sid, '指向', 'evidence-suspect'))
  })

  // 跨案关联
  CROSS_LINKS.forEach((x, i) => {
    addLink(`case-${x.a}`, `case-${x.b}`, x.reason, 'cross-case')
    const a = byId.get(`case-${x.a}`)
    const b = byId.get(`case-${x.b}`)
    if (a) (a.linkedCases ||= []).push(x.b)
    if (b) (b.linkedCases ||= []).push(x.a)
  })
  // 给关联补一个稳定 id（跨案边序号）
  links.filter((l) => l.kind === 'cross-case').forEach((l, i) => { l.crossIndex = i })

  return { nodes, links }
}

export const GRAPH = buildGraph()

/** 统计信息 */
export const GRAPH_STATS = {
  cases: CASES.length,
  persons: GRAPH.nodes.filter((n) => ['detective', 'victim', 'person', 'org'].includes(n.type)).length,
  suspects: SUSPECT_DOSSIERS.length,
  evidences: EVIDENCES.length,
  crossLinks: CROSS_LINKS.length
}
