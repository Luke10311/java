<template>
  <PageShell
    title="我的案卷"
    desc="这里是你亲手经办的卷宗 —— 认领的奇案、递上的线索，都归在名下。点开任一卷，即可续查、补线、追踪进度。"
    crumb="我的案卷"
  >
    <!-- ── 办案概览 ───────────────────────────── -->
    <section class="overview">
      <div class="ov-item">
        <span class="ov-num">{{ claimed.length }}</span>
        <span class="ov-label">认领案件</span>
      </div>
      <span class="ov-sep"></span>
      <div class="ov-item">
        <span class="ov-num">{{ activeCount }}</span>
        <span class="ov-label">缉查中</span>
      </div>
      <span class="ov-sep"></span>
      <div class="ov-item">
        <span class="ov-num">{{ totalClues }}</span>
        <span class="ov-label">递送线索</span>
      </div>
      <span class="ov-sep"></span>
      <div class="ov-item">
        <span class="ov-num gold">{{ totalReward }}</span>
        <span class="ov-label">悬赏合计（两）</span>
      </div>
      <button
        v-if="claimed.length || caseDramas.length"
        class="ov-clear"
        type="button"
        @click="onClearAll"
      >清空案卷</button>
    </section>

    <!-- ── 三个分页 ───────────────────────────── -->
    <div class="tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ on: tab === t.key }"
        type="button"
        role="tab"
        @click="tab = t.key"
      >
        {{ t.label }} <span class="tab-count">{{ t.count }}</span>
      </button>
    </div>

    <!-- ══ 我认领的案件 ══════════════════════════ -->
    <section v-if="tab === 'claimed'">
      <template v-if="claimed.length">
        <article
          v-for="c in claimed"
          :key="c.id"
          class="dossier"
          @click="open(c)"
        >
          <div class="d-pic">
            <img :src="c.image" :alt="c.title + ' 案发写影'" loading="lazy">
            <span class="d-veil" aria-hidden="true"></span>
            <span class="d-tag">{{ c.tag }}</span>
            <span class="d-status" :class="{ closed: c.status === '已封卷' }">{{ c.status }}</span>
          </div>

          <div class="d-body">
            <div class="d-head">
              <h3 class="d-title">{{ c.title }}</h3>
              <span class="d-no">{{ c.no }}</span>
            </div>
            <p class="d-place">◈ {{ c.place }} · {{ c.date }}</p>
            <p class="d-desc">{{ c.summary }}</p>

            <div class="d-progress">
              <span class="dp-label">缉查进度</span>
              <div class="dp-bar"><i :style="{ width: ((intelOf(c.id)?.progress) ?? 0) + '%' }"></i></div>
              <span class="dp-pct">{{ intelOf(c.id)?.progress ?? 0 }}%</span>
            </div>

            <div class="d-foot">
              <span class="d-reward">{{ c.reward }}</span>
              <span class="d-clues">我递线索 <b>{{ clueCount(c.id) }}</b> 条</span>
              <span class="d-actions">
                <button class="act clue" type="button" @click.stop="openClue(c)">✎ 提供线索</button>
                <button class="act detail" type="button" @click.stop="open(c)">翻阅卷宗 ›</button>
                <button class="act drop" type="button" @click.stop="onUnclaim(c)">撤销认领</button>
              </span>
            </div>
          </div>
        </article>
      </template>

      <!-- 空态：不再只是一个「卷」字，直接给出可认领的悬案 -->
      <div v-else class="empty">
        <div class="empty-seal">卷</div>
        <h3 class="empty-title">案卷尚空，等你执笔</h3>
        <p class="empty-text">神捕司案架上还挂着数桩未结奇案。认领一桩，便可翻阅卷宗、递送线索，办案记录都会留在这里。</p>
        <div class="empty-actions">
          <button class="btn-main" type="button" @click="scrollToPending">去认领一桩悬案</button>
          <button class="btn-ghost" type="button" @click="router.push('/')">回首页看奇案</button>
        </div>
      </div>
    </section>

    <!-- ══ 我提供的线索 ══════════════════════════ -->
    <section v-if="tab === 'clues'">
      <template v-if="clueGroups.length">
        <div v-for="g in clueGroups" :key="g.id" class="clue-group">
          <header class="cg-head">
            <img class="cg-pic" :src="g.image" :alt="g.title" loading="lazy">
            <div class="cg-meta">
              <h3 class="cg-title" @click="open(g)">{{ g.title }}</h3>
              <p class="cg-sub">{{ g.place }} · {{ g.no }} · 共 {{ g.list.length }} 条</p>
            </div>
            <button class="cg-open" type="button" @click="openClue(g)">＋ 再补一条</button>
          </header>
          <ul class="clue-list">
            <li v-for="clue in g.list" :key="clue.id" class="clue-item">
              <span class="clue-mark">线</span>
              <div class="clue-content">
                <p class="clue-text">{{ clue.text }}</p>
                <p class="clue-by">{{ clue.author }} · {{ clue.time }}</p>
              </div>
              <button class="clue-del" type="button" title="撤回此线索" @click="onDelClue(g, clue)">✕</button>
            </li>
          </ul>
        </div>
      </template>
      <div v-else class="empty compact">
        <div class="empty-seal">线</div>
        <h3 class="empty-title">还没有递过线索</h3>
        <p class="empty-text">翻到任一桩案子的卷宗，点「提供线索」，你的发现就会记在这里。</p>
        <button class="btn-main" type="button" @click="router.push('/')">去首页看奇案</button>
      </div>
    </section>

    <!-- ══ 追案剧集 ══════════════════════════════ -->
    <section v-if="tab === 'dramas'">
      <template v-if="caseDramas.length">
        <div class="drama-grid">
          <div v-for="d in caseDramas" :key="d.id" class="cell">
            <DramaCard :drama="d" @open="openDrama" />
            <button class="remove" type="button" title="从案卷移出" @click.stop="onRemoveDrama(d)">✕ 移出</button>
          </div>
        </div>
      </template>
      <div v-else class="empty compact">
        <div class="empty-seal">剧</div>
        <h3 class="empty-title">还没有追的剧集</h3>
        <p class="empty-text">首页「精选一案」或剧集页里点「＋ 加入案卷」，追的剧就收在这里。</p>
        <button class="btn-main" type="button" @click="router.push('/series')">去挑剧集</button>
      </div>
    </section>

    <!-- ── 待认领悬案：任何分页下都放在底部，鼓励继续办案 ── -->
    <section ref="pendingRef" class="block pending">
      <div class="sec-head">
        <h3 class="sec-title">待认领悬案</h3>
        <span class="sec-line"></span>
        <span class="sec-sub">共 {{ unclaimed.length }} 桩</span>
      </div>

      <div v-if="unclaimed.length" class="pick-grid">
        <article v-for="c in unclaimed" :key="c.id" class="pick-card" @click="open(c)">
          <div class="pick-pic">
            <img :src="c.image" :alt="c.title" loading="lazy">
            <span class="pick-tag">{{ c.tag }}</span>
          </div>
          <div class="pick-body">
            <h4 class="pick-title">{{ c.title }}</h4>
            <p class="pick-sub">{{ c.place }} · {{ c.status }}</p>
            <p class="pick-reward">{{ c.reward }}</p>
          </div>
          <button class="pick-btn" type="button" @click.stop="onClaim(c)">认领此案</button>
        </article>
      </div>
      <p v-else class="all-claimed">案架上的奇案都已入你名下，好生办吧。</p>
    </section>
  </PageShell>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageShell from '../components/common/PageShell.vue'
import DramaCard from '../components/drama/DramaCard.vue'
import { CASES } from '../data/cases'
import { getIntelById } from '../data/caseIntel'
import {
  claimStore,
  claimedCases,
  clueCount,
  isClaimed,
  totalClues,
  toggleClaim,
  unclaimCase,
  getClues,
  removeClue
} from '../store/claims'
import { caseDramas, clearCases, removeCase } from '../store/cases'
import { showToast } from '../store/shell'

const router = useRouter()
const tab = ref('claimed')
const pendingRef = ref(null)

const claimed = computed(() => claimedCases.value)
const activeCount = computed(() => claimed.value.filter((c) => c.status === '缉查中').length)

/** 悬赏合计：从「悬赏 七千两」这类文本里抽出中文数字，简单汇总 */
const totalReward = computed(() =>
  claimed.value.reduce((sum, c) => sum + parseReward(c.reward), 0)
)

function parseReward(text) {
  const map = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 千: 1000, 万: 10000 }
  const s = String(text || '')
  // 只处理「X千两 / X万两 / 千两」这几种站内写法
  if (s.includes('万')) {
    const m = s.match(/([一二三四五六七八九])?万/)
    return (m?.[1] ? map[m[1]] : 1) * 10000
  }
  const m = s.match(/([一二三四五六七八九])?千/)
  return m ? (m[1] ? map[m[1]] : 1) * 1000 : 0
}

function intelOf(id) {
  return getIntelById(id)
}

/** 我提供的线索，按案件分组 */
const clueGroups = computed(() =>
  Object.keys(claimStore.clues)
    .map((id) => {
      const c = CASES.find((x) => x.id === Number(id))
      if (!c) return null
      const list = claimStore.clues[id]
      if (!list?.length) return null
      return { ...c, list }
    })
    .filter(Boolean)
)

/** 未认领的案件 */
const unclaimed = computed(() => CASES.filter((c) => !isClaimed(c.id)))

const tabs = computed(() => [
  { key: 'claimed', label: '我认领的案件', count: claimed.value.length },
  { key: 'clues', label: '我提供的线索', count: totalClues.value },
  { key: 'dramas', label: '追案剧集', count: caseDramas.value.length }
])

/* ── 交互 ───────────────────────────────────── */

/** 空态里点「去认领一桩悬案」：滚到本页底部的待认领区 */
function scrollToPending() {
  nextTick(() => {
    const el = pendingRef.value
    const scroller = el?.closest('.scroller')
    if (el && scroller) {
      scroller.scrollTo({ top: el.offsetTop - 20, behavior: 'smooth' })
    } else {
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })
}

function open(c) {
  router.push(`/case/${c.id}`)
}

function openDrama(d) {
  router.push(`/drama/${d.id}`)
}

/** 提供线索：跳到卷宗详情并让它自动展开线索表单 */
function openClue(c) {
  router.push({ path: `/case/${c.id}`, query: { clue: '1' } })
}

function onClaim(c) {
  toggleClaim(c.id)
  showToast(`已认领「${c.title}」，卷宗收进你的案卷。`)
}

function onUnclaim(c) {
  unclaimCase(c.id)
  showToast(`已撤销对「${c.title}」的认领。`)
}

function onDelClue(c, clue) {
  removeClue(c.id, clue.id)
  showToast('这条线索已撤回。')
}

function onRemoveDrama(d) {
  removeCase(d.id)
  showToast(`已从案卷中取出《${d.title}》。`)
}

function onClearAll() {
  const claims = claimed.value.length
  const dramas = caseDramas.value.length
  if (claims) {
    [...claimed.value].forEach((c) => unclaimCase(c.id))
  }
  if (dramas) clearCases()
  showToast(`案卷已清空（案件 ${claims} · 剧集 ${dramas}）。`)
}
</script>

<style scoped>
/* ── 办案概览 ───────────────────────────────── */
.overview {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
  margin-bottom: 26px;
  padding: 18px 26px;
  border: 1px solid rgba(216, 176, 106, 0.2);
  border-radius: 10px;
  background:
    radial-gradient(100% 140% at 100% 0%, rgba(216, 176, 106, 0.07), transparent 60%),
    rgba(9, 12, 20, 0.6);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
}
.ov-item { display: flex; flex-direction: column; align-items: center; min-width: 72px; }
.ov-num {
  font-size: 26px;
  line-height: 1.2;
  color: var(--paper);
  text-shadow: 0 0 16px rgba(232, 226, 212, 0.2);
}
.ov-num.gold { color: var(--gold); text-shadow: 0 0 18px rgba(216, 176, 106, 0.4); }
.ov-label { margin-top: 6px; font-size: 12px; letter-spacing: 2px; color: rgba(143, 179, 217, 0.65); }
.ov-sep { width: 1px; height: 34px; background: rgba(216, 176, 106, 0.18); }
.ov-clear {
  margin-left: auto;
  padding: 6px 16px;
  font-family: inherit;
  font-size: 12px;
  letter-spacing: 2px;
  color: rgba(232, 226, 212, 0.6);
  border: 1px solid rgba(143, 179, 217, 0.25);
  border-radius: 5px;
  background: transparent;
  cursor: pointer;
  transition: all 0.25s;
}
.ov-clear:hover { color: #f0a49c; border-color: var(--cinnabar); }

/* ── 分页 ───────────────────────────────────── */
.tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 24px;
  border-bottom: 1px solid rgba(216, 176, 106, 0.16);
}
.tab {
  position: relative;
  padding: 10px 22px 12px;
  font-family: inherit;
  font-size: 15px;
  letter-spacing: 2px;
  color: rgba(232, 226, 212, 0.6);
  border: 0;
  background: transparent;
  cursor: pointer;
  transition: color 0.25s;
}
.tab:hover { color: var(--paper); }
.tab.on { color: var(--gold); }
.tab::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -1px;
  width: 0;
  height: 2px;
  transform: translateX(-50%);
  background: linear-gradient(90deg, transparent, var(--gold), transparent);
  transition: width 0.3s;
}
.tab.on::after { width: 80%; }
.tab-count {
  display: inline-block;
  min-width: 20px;
  padding: 0 6px;
  margin-left: 4px;
  font-size: 12px;
  line-height: 18px;
  text-align: center;
  border-radius: 9px;
  color: rgba(232, 226, 212, 0.7);
  background: rgba(143, 179, 217, 0.12);
}
.tab.on .tab-count { color: #ffe6cf; background: rgba(194, 58, 58, 0.45); }

/* ── 认领案件卷宗卡 ─────────────────────────── */
.dossier {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 0;
  margin-bottom: 22px;
  border: 1px solid rgba(216, 176, 106, 0.22);
  border-radius: 10px;
  overflow: hidden;
  background: linear-gradient(150deg, rgba(18, 26, 43, 0.72), rgba(9, 12, 20, 0.88));
  cursor: pointer;
  transition: border-color 0.3s, box-shadow 0.3s, transform 0.3s;
}
.dossier:hover {
  border-color: rgba(216, 176, 106, 0.5);
  box-shadow: 0 20px 46px rgba(0, 0, 0, 0.5), 0 0 26px rgba(216, 176, 106, 0.1);
  transform: translateY(-3px);
}
.d-pic { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: #0a0e18; }
.d-pic img {
  width: 100%; height: 100%; object-fit: cover; display: block;
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.dossier:hover .d-pic img { transform: scale(1.06); }
.d-veil { position: absolute; inset: 0; background: linear-gradient(180deg, transparent 55%, rgba(9, 12, 20, 0.8) 100%); }
.d-tag {
  position: absolute; top: 12px; left: 12px;
  padding: 3px 10px; font-size: 12px; letter-spacing: 2px; color: #ffe6cf;
  background: rgba(194, 58, 58, 0.88); border-radius: 3px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
}
.d-status {
  position: absolute; bottom: 12px; left: 12px;
  font-size: 12px; letter-spacing: 2px; color: #f0a49c;
}
.d-status.closed { color: rgba(200, 220, 242, 0.85); }

.d-body { padding: 20px 24px; display: flex; flex-direction: column; min-width: 0; }
.d-head { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.d-title {
  margin: 0; font-size: 23px; font-weight: 400; letter-spacing: 4px; color: var(--paper);
}
.dossier:hover .d-title { color: var(--gold); }
.d-no { font-size: 12px; letter-spacing: 2px; color: rgba(216, 176, 106, 0.65); }
.d-place { margin-top: 8px; font-size: 12.5px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.75); }
.d-desc {
  margin-top: 12px; font-size: 13.5px; line-height: 1.85; letter-spacing: 1px;
  color: rgba(232, 226, 212, 0.66);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.d-progress { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
.dp-label { flex-shrink: 0; font-size: 12px; letter-spacing: 2px; color: rgba(143, 179, 217, 0.65); }
.dp-bar {
  flex: 1; height: 5px; border-radius: 3px; overflow: hidden;
  background: rgba(143, 179, 217, 0.14);
}
.dp-bar i {
  display: block; height: 100%; border-radius: 3px;
  background: linear-gradient(90deg, #8e2424, var(--cinnabar), var(--gold));
  box-shadow: 0 0 10px rgba(194, 58, 58, 0.5);
}
.dp-pct { flex-shrink: 0; width: 38px; text-align: right; font-size: 12px; color: var(--gold); }

.d-foot {
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
  margin-top: auto; padding-top: 16px;
}
.d-reward { font-size: 13px; letter-spacing: 1px; color: var(--gold); }
.d-clues { font-size: 12px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.7); }
.d-clues b { color: var(--gold); font-weight: 400; }
.d-actions { margin-left: auto; display: flex; flex-wrap: wrap; gap: 8px; }
.act {
  padding: 6px 13px; font-family: inherit; font-size: 12px; letter-spacing: 1px;
  border-radius: 5px; background: transparent; cursor: pointer; transition: all 0.25s;
}
.act.clue { color: var(--gold); border: 1px solid rgba(216, 176, 106, 0.45); }
.act.clue:hover { color: #ffe9cf; background: rgba(194, 58, 58, 0.35); border-color: var(--cinnabar); }
.act.detail { color: rgba(200, 220, 242, 0.8); border: 1px solid rgba(143, 179, 217, 0.3); }
.act.detail:hover { color: var(--gold); border-color: var(--gold); }
.act.drop { color: rgba(232, 116, 108, 0.75); border: 1px solid rgba(232, 116, 108, 0.25); }
.act.drop:hover { color: #f0a49c; border-color: var(--cinnabar); }

/* ── 线索分组 ───────────────────────────────── */
.clue-group {
  margin-bottom: 20px;
  border: 1px solid rgba(216, 176, 106, 0.18);
  border-radius: 10px;
  overflow: hidden;
  background: rgba(9, 12, 20, 0.55);
}
.cg-head {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(143, 179, 217, 0.1);
  background: rgba(216, 176, 106, 0.04);
}
.cg-pic { width: 68px; height: 46px; object-fit: cover; border-radius: 5px; border: 1px solid rgba(216, 176, 106, 0.2); }
.cg-meta { flex: 1; min-width: 0; }
.cg-title { margin: 0; font-size: 16px; font-weight: 400; letter-spacing: 2px; color: var(--paper); cursor: pointer; transition: color 0.25s; }
.cg-title:hover { color: var(--gold); }
.cg-sub { margin-top: 4px; font-size: 12px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.65); }
.cg-open {
  flex-shrink: 0; padding: 7px 14px; font-family: inherit; font-size: 12px; letter-spacing: 1px;
  color: var(--gold); border: 1px solid rgba(216, 176, 106, 0.45); border-radius: 5px;
  background: transparent; cursor: pointer; transition: all 0.25s;
}
.cg-open:hover { color: #ffe9cf; background: rgba(194, 58, 58, 0.35); border-color: var(--cinnabar); }

.clue-list { list-style: none; padding: 6px 16px 12px; }
.clue-item {
  display: flex; align-items: flex-start; gap: 14px;
  padding: 12px 0;
  border-bottom: 1px solid rgba(143, 179, 217, 0.08);
}
.clue-item:last-child { border-bottom: 0; }
.clue-mark {
  flex-shrink: 0; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: #ffe6cf; background: rgba(194, 58, 58, 0.7); border-radius: 50%;
}
.clue-content { flex: 1; min-width: 0; }
.clue-text { margin: 0; font-size: 14px; line-height: 1.8; letter-spacing: 1px; color: rgba(232, 226, 212, 0.82); }
.clue-by { margin-top: 6px; font-size: 12px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.6); }
.clue-del {
  flex-shrink: 0; padding: 4px 8px; font-family: inherit; font-size: 12px;
  color: rgba(232, 116, 108, 0.6); border: 0; background: transparent; cursor: pointer; transition: color 0.25s;
}
.clue-del:hover { color: #f0a49c; }

/* ── 追案剧集 ───────────────────────────────── */
.drama-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 28px 20px; }
.cell { position: relative; }
.remove {
  margin-top: 8px; width: 100%; padding: 6px 0;
  font-family: inherit; font-size: 12px; letter-spacing: 2px;
  color: rgba(143, 179, 217, 0.55); border: 1px solid rgba(143, 179, 217, 0.16);
  border-radius: 5px; background: transparent; cursor: pointer;
  opacity: 0; transition: all 0.25s;
}
.cell:hover .remove { opacity: 1; }
.remove:hover { color: #f0a49c; border-color: rgba(194, 58, 58, 0.5); }

/* ── 空态 ───────────────────────────────────── */
.empty {
  padding: 56px 30px; text-align: center;
  border: 1px dashed rgba(216, 176, 106, 0.3); border-radius: 10px;
  background:
    radial-gradient(60% 100% at 50% 0%, rgba(216, 176, 106, 0.05), transparent 70%),
    rgba(9, 12, 20, 0.45);
}
.empty.compact { padding: 44px 24px; }
.empty-seal {
  width: 64px; height: 64px; margin: 0 auto 18px;
  display: flex; align-items: center; justify-content: center;
  font-size: 30px; color: rgba(216, 176, 106, 0.7);
  border: 1px solid rgba(216, 176, 106, 0.35); border-radius: 8px;
  background: rgba(216, 176, 106, 0.06);
  transform: rotate(-6deg);
}
.empty-title { margin: 0 0 12px; font-size: 19px; font-weight: 400; letter-spacing: 5px; color: var(--paper); }
.empty-text {
  max-width: 520px; margin: 0 auto 24px;
  font-size: 13px; line-height: 2; letter-spacing: 2px; color: rgba(143, 179, 217, 0.78);
}
.empty-actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }

.btn-main {
  padding: 11px 28px; font-family: inherit; font-size: 15px; letter-spacing: 3px;
  color: #ffe9cf; border: 1px solid rgba(216, 176, 106, 0.45); border-radius: 6px;
  background: linear-gradient(160deg, #b03535 0%, var(--cinnabar) 45%, #8e2424 100%);
  box-shadow: 0 8px 22px rgba(194, 58, 58, 0.35);
  cursor: pointer; transition: transform 0.15s, box-shadow 0.3s;
}
.btn-main:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(194, 58, 58, 0.5); }
.btn-ghost {
  padding: 11px 24px; font-family: inherit; font-size: 15px; letter-spacing: 3px;
  color: rgba(232, 226, 212, 0.8); border: 1px solid rgba(143, 179, 217, 0.3);
  border-radius: 6px; background: transparent; cursor: pointer; transition: all 0.25s;
}
.btn-ghost:hover { border-color: var(--gold); color: var(--gold); }

/* ── 待认领悬案 ─────────────────────────────── */
.block { margin-top: 48px; }
.sec-head { display: flex; align-items: center; gap: 16px; margin-bottom: 18px; }
.sec-title {
  font-size: 19px; font-weight: 400; letter-spacing: 4px; color: var(--paper); white-space: nowrap;
}
.sec-title::before {
  content: ""; display: inline-block; width: 3px; height: 16px; margin-right: 12px;
  vertical-align: -2px; background: linear-gradient(180deg, var(--gold), var(--cinnabar)); border-radius: 2px;
}
.sec-line { flex: 1; height: 1px; background: linear-gradient(90deg, rgba(216, 176, 106, 0.35), transparent); }
.sec-sub { flex-shrink: 0; font-size: 12px; letter-spacing: 2px; color: rgba(216, 176, 106, 0.6); }

.pick-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 16px; }
.pick-card {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 14px;
  border: 1px solid rgba(216, 176, 106, 0.16);
  border-radius: 9px;
  background: rgba(9, 12, 20, 0.55);
  cursor: pointer;
  transition: border-color 0.25s, box-shadow 0.25s, transform 0.2s;
}
.pick-card:hover {
  border-color: rgba(216, 176, 106, 0.45);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.42);
  transform: translateY(-2px);
}
.pick-pic { position: relative; flex-shrink: 0; width: 92px; height: 62px; }
.pick-pic img {
  width: 100%; height: 100%; object-fit: cover; display: block;
  border-radius: 5px; border: 1px solid rgba(216, 176, 106, 0.2);
}
.pick-tag {
  position: absolute; top: 4px; left: 4px;
  padding: 1px 6px; font-size: 10px; letter-spacing: 1px; color: #ffe6cf;
  background: rgba(194, 58, 58, 0.88); border-radius: 3px;
}
.pick-body { flex: 1; min-width: 0; }
.pick-title {
  margin: 0; font-size: 15px; font-weight: 400; letter-spacing: 2px; color: var(--paper);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.pick-card:hover .pick-title { color: var(--gold); }
.pick-sub { margin-top: 4px; font-size: 12px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.65); }
.pick-reward { margin-top: 4px; font-size: 12px; letter-spacing: 1px; color: var(--gold); }
.pick-btn {
  flex-shrink: 0; padding: 8px 14px; font-family: inherit; font-size: 12px; letter-spacing: 2px;
  color: #ffe9cf; border: 1px solid rgba(216, 176, 106, 0.5); border-radius: 5px;
  background: linear-gradient(160deg, #b03535 0%, var(--cinnabar) 48%, #8e2424 100%);
  box-shadow: 0 6px 16px rgba(194, 58, 58, 0.3);
  cursor: pointer; white-space: nowrap; transition: transform 0.2s, box-shadow 0.3s;
}
.pick-btn:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(194, 58, 58, 0.48); }
.all-claimed { font-size: 13px; letter-spacing: 2px; color: rgba(143, 179, 217, 0.7); padding: 16px 0; }

/* ── 响应式 ─────────────────────────────────── */
@media (max-width: 860px) {
  .dossier { grid-template-columns: 1fr; }
  .d-pic { aspect-ratio: 16 / 9; }
  .d-actions { margin-left: 0; }
}
@media (max-width: 640px) {
  .overview { gap: 14px; padding: 16px; }
  .ov-clear { margin-left: 0; }
  .drama-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 22px 14px; }
  .remove { opacity: 1; }
  .pick-grid { grid-template-columns: 1fr; }
  .tab { padding: 10px 14px 12px; font-size: 14px; }
}
</style>
