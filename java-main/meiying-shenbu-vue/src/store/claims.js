/**
 * 办案工作台：认领的案件 + 我提供的线索（无后端，纯前端演示）
 *
 * 「认领此案」把案件 id 存进 claimedIds；「提供线索」把一条条线索挂到
 * 对应案件下，一起落到 localStorage。后端就绪后把 persist() 换成：
 *   POST /api/case/claim    认领 / 撤销
 *   POST /api/case/clue     提交线索
 *   GET  /api/case/workbench 我的办案工作台
 * 字段名保持不变即可，视图层不用动。
 */
import { computed, reactive } from 'vue'
import { CASES } from '../data/cases'

const CLAIM_KEY = 'myss_claimed'
const CLUE_KEY = 'myss_clues'

function readJSON(key, fallback) {
  try {
    const val = JSON.parse(localStorage.getItem(key) || 'null')
    return val ?? fallback
  } catch {
    return fallback
  }
}

function readClaims() {
  const arr = readJSON(CLAIM_KEY, [])
  return Array.isArray(arr) ? arr.map(Number).filter((n) => Number.isFinite(n)) : []
}

function readClues() {
  const obj = readJSON(CLUE_KEY, {})
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {}
  // 兼容脏数据：值必须是数组
  const clean = {}
  for (const [id, list] of Object.entries(obj)) {
    if (Array.isArray(list)) clean[id] = list
  }
  return clean
}

export const claimStore = reactive({
  /** 已认领的案件 id */
  claimedIds: readClaims(),
  /** 按案件 id 分组的线索：{ [caseId]: [{ id, text, author, time }] } */
  clues: readClues()
})

function persistClaims() {
  try {
    localStorage.setItem(CLAIM_KEY, JSON.stringify(claimStore.claimedIds))
  } catch {
    /* 隐私模式下写不进去，忽略即可 */
  }
}

function persistClues() {
  try {
    localStorage.setItem(CLUE_KEY, JSON.stringify(claimStore.clues))
  } catch {
    /* 隐私模式下写不进去，忽略即可 */
  }
}

/* ── 认领 ───────────────────────────────────── */

/** 是否已认领此案 */
export function isClaimed(id) {
  return claimStore.claimedIds.includes(Number(id))
}

/**
 * 认领 / 撤销认领
 * @returns {boolean} true = 本次是认领，false = 本次是撤销
 */
export function toggleClaim(id) {
  const n = Number(id)
  const i = claimStore.claimedIds.indexOf(n)
  if (i >= 0) claimStore.claimedIds.splice(i, 1)
  else claimStore.claimedIds.push(n)
  persistClaims()
  return i < 0
}

/** 撤销认领（幂等），同时清掉该案的线索 */
export function unclaimCase(id) {
  const n = Number(id)
  const i = claimStore.claimedIds.indexOf(n)
  if (i >= 0) {
    claimStore.claimedIds.splice(i, 1)
    persistClaims()
  }
  if (claimStore.clues[n]?.length) {
    delete claimStore.clues[n]
    persistClues()
  }
}

/** 我认领的案件对象（按认领顺序，找不到的 id 自动跳过） */
export const claimedCases = computed(() => {
  const byId = new Map(CASES.map((c) => [c.id, c]))
  return claimStore.claimedIds.map((id) => byId.get(id)).filter(Boolean)
})

/* ── 线索 ───────────────────────────────────── */

/** 某案我提供的线索列表 */
export function getClues(id) {
  return claimStore.clues[Number(id)] || []
}

/** 某案线索条数 */
export function clueCount(id) {
  return getClues(id).length
}

/** 我提供的线索总条数 */
export const totalClues = computed(() =>
  Object.values(claimStore.clues).reduce((sum, list) => sum + (list?.length || 0), 0)
)

/**
 * 提交一条线索
 * @returns {object} 新增的线索对象
 */
export function addClue(caseId, text, author = '') {
  const id = Number(caseId)
  const clue = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text: String(text || '').trim(),
    author: String(author || '').trim() || '无名捕快',
    time: formatNow()
  }
  if (!claimStore.clues[id]) claimStore.clues[id] = []
  claimStore.clues[id].unshift(clue)
  persistClues()
  return clue
}

/** 删除一条线索 */
export function removeClue(caseId, clueId) {
  const id = Number(caseId)
  const list = claimStore.clues[id]
  if (!list) return
  const i = list.findIndex((c) => c.id === clueId)
  if (i >= 0) {
    list.splice(i, 1)
    if (!list.length) delete claimStore.clues[id]
    persistClues()
  }
}

/** 按本机时间生成「永昌」风味的时间戳（同时保留可读的公历） */
function formatNow() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
