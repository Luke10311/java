<template>
  <PageShell
    title="人物关系图谱"
    desc="九桩奇案、一城疑人。神捕、死者、疑凶与关键物证彼此牵连——点任一节点，顺着线索查下去。"
    crumb="人物关系"
  >
    <template #head-extra>
      <div class="stat-row">
        <span class="stat"><b>{{ stats.cases }}</b> 桩奇案</span>
        <span class="stat"><b>{{ stats.persons }}</b> 位人物</span>
        <span class="stat danger"><b>{{ stats.suspects }}</b> 名疑凶</span>
        <span class="stat"><b>{{ stats.evidences }}</b> 件物证</span>
        <span class="stat"><b>{{ stats.crossLinks }}</b> 条暗线</span>
      </div>
    </template>

    <div class="toolbar">
      <div class="filters">
        <button
          v-for="f in filters"
          :key="f.key"
          type="button"
          class="chip"
          :class="{ on: filter === f.key }"
          @click="setFilter(f.key)"
        >{{ f.label }}</button>
      </div>

      <div class="tools">
        <div class="search">
          <span>🔍</span>
          <input v-model="keyword" type="text" placeholder="搜人物 / 案件 / 物证" @keyup.enter="pickFirst" />
          <button v-if="keyword" type="button" class="clear" @click="keyword = ''">×</button>
          <div v-if="searchResults.length" class="search-pop">
            <button v-for="n in searchResults" :key="n.id" type="button" @click="pickResult(n)">
              <i class="dot" :style="{ background: typeColor(n.type) }"></i>
              <span>{{ n.label }}</span>
              <em>{{ typeLabel(n.type) }}</em>
            </button>
          </div>
        </div>
        <button type="button" class="tool-btn" title="放大" @click="zoom(1.2)">＋</button>
        <button type="button" class="tool-btn" title="缩小" @click="zoom(1 / 1.2)">－</button>
        <button type="button" class="tool-btn reset" title="重置视图" @click="resetView">⟲</button>
      </div>
    </div>

    <div v-if="caseSet" class="active-filter">
      已按人物牵涉的案件筛选 ·
      <button type="button" @click="clearCaseFilter">显示全部 ×</button>
    </div>

    <div class="graph-layout">
      <!-- ── 图谱画布 ─────────────────────────── -->
      <div class="canvas" ref="canvasEl">
        <svg
          ref="svgEl"
          :viewBox="`${view.x} ${view.y} ${view.w} ${view.h}`"
          preserveAspectRatio="xMidYMid meet"
          @pointerdown="onCanvasDown"
          @pointermove="onCanvasMove"
          @pointerup="onCanvasUp"
          @pointercancel="onCanvasUp"
          @wheel="onWheel"
        >
          <defs>
            <filter id="nodeGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <!-- 关系连线 -->
          <g class="edges">
            <g v-for="l in visibleLinks" :key="l.id">
              <line
                :x1="pos(l.source).x" :y1="pos(l.source).y"
                :x2="pos(l.target).x" :y2="pos(l.target).y"
                :class="{
                  hot: isHotLink(l),
                  dim: activeId && !isHotLink(l),
                  cross: l.kind === 'cross-case',
                  suspect: l.kind === 'suspect-case' || l.kind === 'evidence-suspect'
                }"
              />
              <text
                v-if="isHotLink(l) && l.kind !== 'case-person'"
                class="edge-label"
                :x="(pos(l.source).x + pos(l.target).x) / 2"
                :y="(pos(l.source).y + pos(l.target).y) / 2 - 6"
              >{{ l.rel }}</text>
            </g>
          </g>

          <!-- 节点 -->
          <g
            v-for="n in visibleNodes"
            :key="n.id"
            class="node"
            :class="{ selected: selected?.id === n.id, dim: activeId && !isNeighbor(n.id) }"
            :transform="`translate(${n.x}, ${n.y})`"
            @pointerdown="onNodeDown(n, $event)"
            @pointerenter="hovered = n"
            @pointerleave="hovered = null"
            @click="onNodeClick(n)"
            @dblclick="onNodeDblClick(n)"
          >
            <circle
              v-if="n.type !== 'case'"
              :r="radius(n)"
              :fill="typeShade(n.type)"
              :stroke="typeColor(n.type)"
              :stroke-width="selected?.id === n.id ? 3 : 1.6"
              :filter="selected?.id === n.id ? 'url(#nodeGlow)' : ''"
            />
            <g v-else>
              <rect
                :x="-16" :y="-16" :width="32" :height="32" rx="5"
                :fill="typeShade(n.type)" :stroke="typeColor(n.type)"
                :stroke-width="selected?.id === n.id ? 3 : 1.8"
                :filter="selected?.id === n.id ? 'url(#nodeGlow)' : ''"
              />
              <text class="seal" y="6">案</text>
            </g>
            <text class="node-label" :y="radius(n) + 16">{{ n.short }}</text>
          </g>
        </svg>

        <!-- 图例 -->
        <div class="legend">
          <span v-for="(cfg, key) in legendTypes" :key="key">
            <i :style="{ background: cfg.color }"></i>{{ cfg.label }}
          </span>
        </div>
        <p class="canvas-hint">拖节点可移位 · 拖空白可平移 · Ctrl+滚轮缩放 · 双击案件看卷宗</p>
      </div>

      <!-- ── 详情面板 ─────────────────────────── -->
      <aside class="detail">
        <template v-if="selected">
          <div class="detail-head">
            <span class="badge" :style="{ color: typeColor(selected.type), borderColor: typeColor(selected.type) }">
              {{ typeLabel(selected.type) }}
            </span>
            <span v-if="selected.status" class="status">{{ selected.status }}</span>
            <h3>{{ selected.label }}</h3>
            <p v-if="selected.no" class="meta">{{ selected.no }} · {{ selected.date }}</p>
            <p v-else-if="selected.place" class="meta">{{ selected.place }}</p>
          </div>

          <!-- 案件 -->
          <template v-if="selected.type === 'case'">
            <p class="summary">{{ selected.summary || selected.desc }}</p>
            <button class="link-btn primary" type="button" @click="openCase(selected.caseId)">翻阅完整卷宗 ›</button>

            <div v-if="peopleOf(selected.caseId).length" class="group">
              <h4>卷中人 <small>{{ peopleOf(selected.caseId).length }}</small></h4>
              <button v-for="p in peopleOf(selected.caseId)" :key="p.id" type="button" class="row" @click="selectNode(p)">
                <i class="dot" :style="{ background: typeColor(p.type) }"></i>
                <span><b>{{ p.label }}</b><em>{{ p.roles.join(' / ') }}</em></span>
                <i class="arr">›</i>
              </button>
            </div>

            <div v-if="suspectOf(selected.caseId)" class="group">
              <h4>重点嫌疑</h4>
              <button class="row suspect" type="button" @click="selectNode(suspectOf(selected.caseId))">
                <i class="dot" :style="{ background: typeColor('suspect') }"></i>
                <span><b>{{ suspectOf(selected.caseId).label }}</b><em>{{ suspectOf(selected.caseId).summary.slice(0, 34) }}…</em></span>
                <i class="arr">›</i>
              </button>
            </div>

            <div v-if="evidenceOf(selected.caseId).length" class="group">
              <h4>关键物证</h4>
              <button v-for="e in evidenceOf(selected.caseId)" :key="e.id" type="button" class="row" @click="selectNode(e)">
                <i class="dot" :style="{ background: typeColor('evidence') }"></i>
                <span><b>{{ e.label }}</b><em>{{ e.desc.slice(0, 30) }}…</em></span>
                <i class="arr">›</i>
              </button>
            </div>

            <div v-if="crossOf(selected.caseId).length" class="group">
              <h4>暗线相连</h4>
              <button v-for="x in crossOf(selected.caseId)" :key="x.other.caseId" type="button" class="row cross" @click="selectNode(x.other)">
                <i class="dot" :style="{ background: typeColor('case') }"></i>
                <span><b>{{ x.other.label }}</b><em>{{ x.reason }}</em></span>
                <i class="arr">›</i>
              </button>
            </div>
          </template>

          <!-- 人物 -->
          <template v-else-if="['detective', 'victim', 'person', 'org'].includes(selected.type)">
            <PersonProfile :profile="selected.profile" />
            <p v-if="selected.notes" class="summary">{{ selected.notes }}</p>
            <div class="group">
              <h4>卷中身份</h4>
              <p class="roles">{{ selected.roles.join(' · ') }}</p>
            </div>
            <div class="group">
              <h4>牵涉案件 <small>{{ selected.cases.length }}</small></h4>
              <button v-for="cid in selected.cases" :key="cid" type="button" class="row" @click="selectNode(nodeById.get('case-' + cid))">
                <i class="dot" :style="{ background: typeColor('case') }"></i>
                <span><b>{{ caseTitle(cid) }}</b><em>{{ casePlace(cid) }}</em></span>
                <i class="arr">›</i>
              </button>
            </div>
            <button class="link-btn" type="button" @click="filterByCases(selected.cases)">只看ta牵涉的案件</button>
          </template>

          <!-- 疑凶 -->
          <template v-else-if="selected.type === 'suspect'">
            <PersonProfile :profile="selected.profile" />
            <p class="summary">{{ selected.summary }}</p>
            <div class="group">
              <h4>指向ta的物证</h4>
              <button v-for="ev in evidencesForSuspect(selected.id)" :key="ev.id" type="button" class="row" @click="selectNode(ev)">
                <i class="dot" :style="{ background: typeColor('evidence') }"></i>
                <span><b>{{ ev.label }}</b><em>{{ ev.desc.slice(0, 32) }}…</em></span>
                <i class="arr">›</i>
              </button>
            </div>
            <div class="group">
              <h4>关系链</h4>
              <p class="roles">{{ selected.related.join(' · ') }}</p>
            </div>
            <button class="link-btn primary" type="button" @click="openCase(selected.caseId)">查此案卷宗 ›</button>
          </template>

          <!-- 物证 -->
          <template v-else-if="selected.type === 'evidence'">
            <p class="summary">{{ selected.desc }}</p>
            <div class="group">
              <h4>所属案件</h4>
              <button class="row" type="button" @click="selectNode(nodeById.get('case-' + selected.caseId))">
                <i class="dot" :style="{ background: typeColor('case') }"></i>
                <span><b>{{ caseTitle(selected.caseId) }}</b><em>{{ casePlace(selected.caseId) }}</em></span>
                <i class="arr">›</i>
              </button>
            </div>
            <div class="group">
              <h4>指向疑凶</h4>
              <button v-for="sid in (selected.suspects || [])" :key="sid" type="button" class="row suspect" @click="selectNode(nodeById.get(sid))">
                <i class="dot" :style="{ background: typeColor('suspect') }"></i>
                <span><b>{{ nodeById.get(sid)?.label }}</b><em>重点嫌疑</em></span>
                <i class="arr">›</i>
              </button>
            </div>
          </template>
        </template>

        <div v-else class="empty">
          <div class="empty-seal">案</div>
          <h3>点一个节点开始查案</h3>
          <p>案件是方印，疑凶是朱红，物证是紫珠。<br />顺着连线，看看谁和谁有关。</p>
        </div>
      </aside>
    </div>
  </PageShell>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageShell from '../components/common/PageShell.vue'
import PersonProfile from '../components/relations/PersonProfile.vue'
import { CROSS_LINKS, GRAPH, GRAPH_STATS, NODE_TYPES } from '../data/relations'

const route = useRoute()
const router = useRouter()
const stats = GRAPH_STATS

/* ── 图谱状态 ─────────────────────────────── */
const W = 1000
const H = 680
const graphNodes = ref(GRAPH.nodes.map((n) => ({ ...n, x: 0, y: 0, vx: 0, vy: 0, fixed: false })))
const graphLinks = GRAPH.links
const nodeById = computed(() => new Map(graphNodes.value.map((n) => [n.id, n])))
const pos = (id) => nodeById.value.get(id) || { x: 0, y: 0 }

const selected = ref(null)
const hovered = ref(null)
const keyword = ref('')
const filter = ref('all')
const view = reactive({ x: 0, y: 0, w: W, h: H })
const canvasEl = ref(null)
const svgEl = ref(null)

const filters = [
  { key: 'all', label: '全图谱' },
  { key: 'case', label: '案件' },
  { key: 'detective', label: '神捕司' },
  { key: 'suspect', label: '疑凶' },
  { key: 'evidence', label: '物证' },
  { key: 'victim', label: '死者' },
  { key: 'person', label: '关联人' }
]
const legendTypes = {
  case: NODE_TYPES.case,
  detective: NODE_TYPES.detective,
  suspect: NODE_TYPES.suspect,
  victim: NODE_TYPES.victim,
  evidence: NODE_TYPES.evidence
}
const typeColor = (t) => NODE_TYPES[t]?.color || '#8aa'
const typeLabel = (t) => NODE_TYPES[t]?.label || t
const typeShade = (t) => {
  const c = typeColor(t)
  return c + '22'
}
const radius = (n) => (n.type === 'suspect' ? 13 : n.type === 'evidence' ? 10 : n.type === 'case' ? 16 : 9)

/* ── 筛选 / 搜索 ───────────────────────────── */
const caseSet = ref(null)
const visibleNodes = computed(() => {
  let arr = filter.value === 'all' ? graphNodes.value : graphNodes.value.filter((n) => n.type === filter.value)
  if (caseSet.value) {
    const set = caseSet.value
    arr = arr.filter((n) => {
      if (n.type === 'case') return set.has(n.caseId)
      if (n.cases?.length) return n.cases.some((c) => set.has(c))
      return n.caseId != null && set.has(n.caseId)
    })
  }
  return arr
})
const visibleIds = computed(() => new Set(visibleNodes.value.map((n) => n.id)))
const visibleLinks = computed(() => graphLinks.filter((l) => visibleIds.value.has(l.source) && visibleIds.value.has(l.target)))

function setFilter(key) {
  filter.value = key
  caseSet.value = null
  nextTick(() => { kick(0.5) })
}
function filterByCases(ids) {
  if (!ids?.length) return
  caseSet.value = new Set(ids)
  filter.value = 'all'
  selected.value = nodeById.value.get(`case-${ids[0]}`)
  nextTick(() => { kick(0.5) })
}
function clearCaseFilter() {
  caseSet.value = null
  kick(0.5)
}

const searchResults = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return []
  return graphNodes.value.filter((n) => n.label.toLowerCase().includes(k)).slice(0, 8)
})
function pickResult(n) {
  keyword.value = ''
  selectNode(n)
}
function pickFirst() {
  if (searchResults.value.length) pickResult(searchResults.value[0])
}

/* ── 高亮关系 ─────────────────────────────── */
const activeId = computed(() => hovered.value?.id || selected.value?.id || null)
function isNeighbor(id) {
  const aid = activeId.value
  if (!aid) return true
  if (id === aid) return true
  return graphLinks.some(
    (l) => (l.source === aid && l.target === id) || (l.target === aid && l.source === id)
  )
}
function isHotLink(l) {
  const aid = activeId.value
  return !!aid && (l.source === aid || l.target === aid)
}

/* ── 力导向布局 ───────────────────────────── */
let alpha = 1
let raf = null
function initPositions() {
  const cases = graphNodes.value.filter((n) => n.type === 'case')
  cases.forEach((n, i) => {
    const a = (i / cases.length) * Math.PI * 2 - Math.PI / 2
    n.x = W / 2 + Math.cos(a) * 290
    n.y = H / 2 + Math.sin(a) * 225
  })
  graphNodes.value.filter((n) => n.type !== 'case').forEach((n, i) => {
    const c = cases[i % cases.length]
    const a = i * 2.399
    n.x = c.x + Math.cos(a) * 80
    n.y = c.y + Math.sin(a) * 80
  })
}

function tick() {
  const arr = visibleNodes.value
  const a = alpha
  // 斥力
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const p = arr[i]
      const q = arr[j]
      let dx = q.x - p.x
      let dy = q.y - p.y
      let d2 = dx * dx + dy * dy
      if (d2 < 4) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 4 }
      const d = Math.sqrt(d2)
      const f = (2800 / d2) * a
      const fx = (dx / d) * f
      const fy = (dy / d) * f
      p.vx -= fx; p.vy -= fy
      q.vx += fx; q.vy += fy
    }
  }
  // 弹簧
  visibleLinks.value.forEach((l) => {
    const s = nodeById.value.get(l.source)
    const t = nodeById.value.get(l.target)
    if (!s || !t) return
    const dx = t.x - s.x
    const dy = t.y - s.y
    const d = Math.sqrt(dx * dx + dy * dy) || 1
    const rest = l.kind === 'cross-case' ? 190 : l.kind === 'case-person' ? 125 : 95
    const k = l.kind === 'cross-case' ? 0.006 : 0.016
    const f = (d - rest) * k * a
    s.vx += (dx / d) * f; s.vy += (dy / d) * f
    t.vx -= (dx / d) * f; t.vy -= (dy / d) * f
  })
  // 向心力 + 分层（案件靠中间）
  arr.forEach((n) => {
    const ty = n.type === 'case' ? H / 2 : n.type === 'suspect' ? H / 2 - 40 : H / 2 + 40
    n.vx += (W / 2 - n.x) * 0.0016 * a
    n.vy += (ty - n.y) * 0.0012 * a
  })
  // 积分
  arr.forEach((n) => {
    if (n.fixed) { n.vx = 0; n.vy = 0; return }
    n.vx *= 0.84; n.vy *= 0.84
    n.x += n.vx; n.y += n.vy
    n.x = Math.max(50, Math.min(W - 50, n.x))
    n.y = Math.max(45, Math.min(H - 45, n.y))
  })
  alpha *= 0.985
}

function kick(a = 0.45) {
  alpha = a
  cancelAnimationFrame(raf)
  const loop = () => {
    tick()
    if (alpha > 0.015) raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
}

/* ── 视图交互 ─────────────────────────────── */
function zoom(factor) {
  const cx = view.x + view.w / 2
  const cy = view.y + view.h / 2
  const nw = Math.max(420, Math.min(W * 1.8, view.w * factor))
  const nh = nw * (H / W)
  view.x = cx - nw / 2
  view.y = cy - nh / 2
  view.w = nw
  view.h = nh
}
function resetView() {
  view.x = 0; view.y = 0; view.w = W; view.h = H
  selected.value = null
  filter.value = 'all'
  caseSet.value = null
  graphNodes.value.forEach((n) => { n.fixed = false })
  initPositions()
  kick(1)
}
function panTo(n) {
  view.x = n.x - view.w / 2
  view.y = n.y - view.h / 2
}

function svgPoint(e) {
  const rect = svgEl.value.getBoundingClientRect()
  return {
    x: view.x + ((e.clientX - rect.left) / rect.width) * view.w,
    y: view.y + ((e.clientY - rect.top) / rect.height) * view.h
  }
}

let dragNode = null
let dragOffset = { x: 0, y: 0 }
let nodeMoved = false
function onNodeDown(n, e) {
  if (e.button !== 0) return
  e.stopPropagation()
  const pt = svgPoint(e)
  dragNode = n
  dragOffset = { x: pt.x - n.x, y: pt.y - n.y }
  nodeMoved = false
  n.fixed = true
  svgEl.value.setPointerCapture?.(e.pointerId)
}
function onCanvasDown(e) {
  if (e.button !== 0 || dragNode) return
  const pt = svgPoint(e)
  panState = { sx: pt.x, sy: pt.y, vx: view.x, vy: view.y }
  canvasEl.value?.setPointerCapture?.(e.pointerId)
}
let panState = null
function onCanvasMove(e) {
  if (dragNode) {
    const pt = svgPoint(e)
    const dx = pt.x - dragOffset.x - dragNode.x
    const dy = pt.y - dragOffset.y - dragNode.y
    if (Math.abs(dx) + Math.abs(dy) > 1) nodeMoved = true
    dragNode.x = pt.x - dragOffset.x
    dragNode.y = pt.y - dragOffset.y
    dragNode.vx = 0; dragNode.vy = 0
    kick(0.12)
  } else if (panState) {
    const pt = svgPoint(e)
    view.x = panState.vx - (pt.x - panState.sx)
    view.y = panState.vy - (pt.y - panState.sy)
  }
}
function onCanvasUp() {
  if (dragNode) {
    dragNode.fixed = false
    dragNode = null
    kick(0.25)
  }
  panState = null
}
function onWheel(e) {
  if (!e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08)
}
function onNodeClick(n) {
  if (nodeMoved) { nodeMoved = false; return }
  selectNode(n)
}
function onNodeDblClick(n) {
  if (n.type === 'case') openCase(n.caseId)
}
function selectNode(n) {
  if (!n) return
  if (filter.value !== 'all' && n.type !== filter.value) filter.value = 'all'
  selected.value = n
  panTo(n)
}

/* ── 详情面板取数 ─────────────────────────── */
const caseTitle = (id) => GRAPH.nodes.find((n) => n.id === `case-${id}`)?.label || `第 ${id} 案`
const casePlace = (id) => GRAPH.nodes.find((n) => n.id === `case-${id}`)?.place || ''
function peopleOf(cid) {
  return graphNodes.value.filter((n) => ['detective', 'victim', 'person', 'org'].includes(n.type) && n.cases?.includes(cid))
}
const suspectOf = (cid) => graphNodes.value.find((n) => n.type === 'suspect' && n.caseId === cid)
const evidenceOf = (cid) => graphNodes.value.filter((n) => n.type === 'evidence' && n.caseId === cid)
const evidencesForSuspect = (sid) => graphNodes.value.filter((n) => n.type === 'evidence' && n.suspects?.includes(sid))
function crossOf(cid) {
  return CROSS_LINKS.filter((x) => x.a === cid || x.b === cid).map((x) => ({
    reason: x.reason,
    other: nodeById.value.get(`case-${x.a === cid ? x.b : x.a}`)
  })).filter((x) => x.other)
}
function openCase(id) {
  router.push(`/case/${id}`)
}

/* ── 生命周期 ─────────────────────────────── */
onMounted(() => {
  initPositions()
  kick(1)
  const cid = Number(route.query.case)
  if (cid) {
    nextTick(() => {
      const target = nodeById.value.get(`case-${cid}`)
      if (target) {
        selected.value = target
        panTo(target)
      }
    })
  }
  // 从案件详情的「在场人物」点进来：直接聚焦该人物，右侧显示档案
  const personKey = route.query.person
  if (personKey) {
    nextTick(() => {
      const target = nodeById.value.get(`p-${personKey}`)
      if (target) {
        selected.value = target
        panTo(target)
      }
    })
  }
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.stat-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.stat {
  padding: 6px 13px; font-size: 12px; letter-spacing: 1px;
  color: rgba(232, 226, 212, 0.68);
  border: 1px solid rgba(216, 176, 106, 0.22);
  border-radius: 4px; background: rgba(216, 176, 106, 0.05);
}
.stat b { color: var(--gold); font-size: 16px; margin-right: 3px; font-weight: 500; }
.stat.danger b { color: #e0564c; }

.toolbar {
  display: flex; justify-content: space-between; align-items: center;
  flex-wrap: wrap; gap: 12px; margin-bottom: 14px;
}
.filters, .tools { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.chip {
  padding: 7px 14px; font-family: inherit; font-size: 13px; letter-spacing: 1px;
  color: rgba(232, 226, 212, 0.62); background: rgba(7, 9, 15, 0.45);
  border: 1px solid rgba(216, 176, 106, 0.2); border-radius: 20px; cursor: pointer;
  transition: all 0.25s;
}
.chip:hover { color: var(--paper); border-color: rgba(216, 176, 106, 0.55); }
.chip.on {
  color: #1a1206; background: linear-gradient(160deg, #e6c684, var(--gold));
  border-color: var(--gold); box-shadow: 0 4px 16px rgba(216, 176, 106, 0.3);
}
.search {
  position: relative;
  display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 10px;
  border: 1px solid rgba(216, 176, 106, 0.24); border-radius: 5px;
  background: rgba(7, 9, 15, 0.5);
}
.search span { font-size: 13px; opacity: 0.7; }
.search input {
  width: 160px; border: 0; outline: 0; background: transparent;
  color: var(--paper); font-family: inherit; font-size: 13px;
}
.search input::placeholder { color: rgba(232, 226, 212, 0.32); }
.clear { border: 0; background: none; color: rgba(232, 226, 212, 0.5); cursor: pointer; font-size: 16px; }
.tool-btn {
  width: 34px; height: 34px; border-radius: 5px; cursor: pointer;
  border: 1px solid rgba(216, 176, 106, 0.24); background: rgba(7, 9, 15, 0.5);
  color: var(--gold); font-size: 17px; transition: all 0.25s;
}
.tool-btn:hover { border-color: var(--gold); background: rgba(216, 176, 106, 0.12); }
.tool-btn.reset { font-size: 15px; }

.search-pop {
  position: absolute; z-index: 5; top: calc(100% + 6px); right: 0;
  width: 280px; padding: 6px; border-radius: 8px;
  background: rgba(12, 15, 24, 0.96); border: 1px solid rgba(216, 176, 106, 0.3);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.6);
}
.active-filter {
  margin: -4px 0 12px; font-size: 12px; letter-spacing: 1px;
  color: rgba(216, 176, 106, 0.8);
}
.active-filter button {
  font-family: inherit; font-size: 12px; color: var(--paper); cursor: pointer;
  border: 0; background: transparent; text-decoration: underline;
}
.search-pop button {
  display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 10px;
  border: 0; border-radius: 5px; background: transparent; color: var(--paper);
  font-family: inherit; font-size: 13px; text-align: left; cursor: pointer;
}
.search-pop button:hover { background: rgba(216, 176, 106, 0.12); }
.search-pop em { margin-left: auto; font-size: 11px; font-style: normal; color: rgba(232, 226, 212, 0.4); }

.graph-layout {
  display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 18px;
  align-items: stretch;
}
.canvas {
  position: relative; min-height: 620px; border-radius: 10px; overflow: hidden;
  border: 1px solid rgba(216, 176, 106, 0.18);
  background:
    radial-gradient(ellipse at 50% 40%, rgba(43, 68, 99, 0.16), transparent 65%),
    rgba(7, 9, 15, 0.55);
}
.canvas svg { display: block; width: 100%; height: 100%; min-height: 620px; touch-action: none; cursor: grab; }
.canvas svg:active { cursor: grabbing; }

.edges line { stroke: rgba(216, 176, 106, 0.24); stroke-width: 1.1; transition: stroke 0.25s, opacity 0.25s; }
.edges line.cross { stroke: rgba(216, 176, 106, 0.4); stroke-dasharray: 5 4; }
.edges line.suspect { stroke: rgba(224, 86, 76, 0.38); }
.edges line.hot { stroke: var(--gold); stroke-width: 2.2; opacity: 1; }
.edges line.dim { opacity: 0.08; }
.edge-label {
  fill: rgba(232, 226, 212, 0.72); font-size: 10px; text-anchor: middle;
  paint-order: stroke; stroke: rgba(7, 9, 15, 0.95); stroke-width: 4px;
}
.node { cursor: pointer; transition: opacity 0.25s; }
.node.dim { opacity: 0.22; }
.node circle, .node rect { transition: filter 0.25s, stroke-width 0.25s; }
.node:hover circle, .node:hover rect { filter: url(#nodeGlow); }
.seal { fill: #ffe6cf; font-size: 14px; text-anchor: middle; pointer-events: none; }
.node-label {
  fill: rgba(232, 226, 212, 0.82); font-size: 11px; text-anchor: middle;
  paint-order: stroke; stroke: rgba(7, 9, 15, 0.92); stroke-width: 3.5px;
  pointer-events: none;
}
.node.selected .node-label { fill: var(--gold); }

.legend {
  position: absolute; left: 14px; bottom: 36px; display: flex; flex-wrap: wrap; gap: 10px;
  padding: 8px 12px; border-radius: 6px; font-size: 11px; color: rgba(232, 226, 212, 0.66);
  background: rgba(7, 9, 15, 0.72); border: 1px solid rgba(216, 176, 106, 0.14);
}
.legend span { display: flex; align-items: center; gap: 5px; }
.legend i { width: 8px; height: 8px; border-radius: 50%; }
.canvas-hint {
  position: absolute; left: 14px; bottom: 10px; margin: 0;
  font-size: 10.5px; letter-spacing: 1px; color: rgba(232, 226, 212, 0.34);
}

.detail {
  min-height: 620px; max-height: 780px; overflow-y: auto; padding: 22px;
  border-radius: 10px; border: 1px solid rgba(216, 176, 106, 0.18);
  background: linear-gradient(160deg, rgba(20, 24, 35, 0.82), rgba(9, 11, 18, 0.88));
}
.detail::-webkit-scrollbar { width: 5px; }
.detail::-webkit-scrollbar-thumb { background: rgba(216, 176, 106, 0.3); border-radius: 3px; }
.detail-head { padding-bottom: 14px; border-bottom: 1px solid rgba(216, 176, 106, 0.16); }
.badge {
  display: inline-block; padding: 3px 9px; font-size: 11px; letter-spacing: 1px;
  border: 1px solid; border-radius: 3px;
}
.status { margin-left: 8px; font-size: 11px; color: #e0564c; }
.detail-head h3 { margin: 12px 0 6px; font-size: 20px; font-weight: 400; letter-spacing: 2px; color: var(--paper); }
.meta { margin: 0; font-size: 11px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.55); }
.summary {
  margin: 14px 0; font-size: 12.5px; line-height: 1.95; color: rgba(232, 226, 212, 0.7);
  text-align: justify;
}
.group { margin-top: 18px; }
.group h4 {
  margin: 0 0 9px; font-size: 12px; font-weight: 400; letter-spacing: 2px;
  color: var(--gold); padding-left: 9px; border-left: 2px solid var(--cinnabar);
}
.group h4 small { color: rgba(232, 226, 212, 0.4); font-size: 11px; }
.row {
  display: flex; align-items: center; gap: 9px; width: 100%; padding: 9px 8px; margin-bottom: 5px;
  border: 1px solid rgba(216, 176, 106, 0.12); border-radius: 5px;
  background: rgba(216, 176, 106, 0.03); color: var(--paper);
  font-family: inherit; text-align: left; cursor: pointer; transition: all 0.22s;
}
.row:hover { border-color: rgba(216, 176, 106, 0.45); background: rgba(216, 176, 106, 0.09); transform: translateX(2px); }
.row.suspect:hover { border-color: rgba(224, 86, 76, 0.5); }
.row.cross { border-style: dashed; }
.row span { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.row b { font-size: 12.5px; font-weight: 400; }
.row em { font-size: 10.5px; font-style: normal; color: rgba(232, 226, 212, 0.42); line-height: 1.5; }
.dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.arr { margin-left: auto; color: rgba(216, 176, 106, 0.5); font-style: normal; }
.roles { margin: 0; font-size: 12.5px; line-height: 1.9; color: rgba(232, 226, 212, 0.72); }
.link-btn {
  margin-top: 16px; width: 100%; padding: 9px; font-family: inherit; font-size: 12.5px;
  letter-spacing: 2px; color: rgba(232, 226, 212, 0.75); cursor: pointer;
  border: 1px solid rgba(143, 179, 217, 0.3); border-radius: 5px; background: transparent;
  transition: all 0.25s;
}
.link-btn:hover { color: var(--gold); border-color: var(--gold); }
.link-btn.primary {
  color: #ffe9cf; border-color: rgba(216, 176, 106, 0.5);
  background: linear-gradient(160deg, #9e3030, var(--cinnabar));
}
.link-btn.primary:hover { box-shadow: 0 6px 20px rgba(194, 58, 58, 0.4); }

.empty { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; }
.empty-seal {
  width: 62px; height: 62px; display: flex; align-items: center; justify-content: center;
  border: 2px solid rgba(194, 58, 58, 0.6); border-radius: 8px; color: #d96a6a;
  font-size: 30px; transform: rotate(-8deg); opacity: 0.8;
}
.empty h3 { margin: 22px 0 8px; font-size: 16px; font-weight: 400; letter-spacing: 2px; color: var(--paper); }
.empty p { margin: 0; font-size: 12px; line-height: 2; color: rgba(232, 226, 212, 0.45); }

@media (max-width: 980px) {
  .graph-layout { grid-template-columns: 1fr; }
  .canvas, .canvas svg { min-height: 480px; }
  .detail { min-height: auto; max-height: none; }
}
</style>
