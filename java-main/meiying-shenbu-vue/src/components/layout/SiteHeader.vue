<template>
  <!-- 站点导航栏：吸顶，滚动后加深底色 -->
  <header class="nav" :class="{ solid }">
    <div class="nav-inner">
      <!-- 品牌 -->
      <a class="brand" href="javascript:;" @click="go(MENUS[0])">
        <span class="brand-seal">捕</span>
        <span class="brand-text">
          <strong>魅影神捕</strong>
          <em>夜巡百案 · 缉魅归真</em>
        </span>
      </a>

      <!-- 主导航：菜单项多时能横向滚动 / 拖拽，两侧箭头可点到被遮住的项 -->
      <div class="menu-wrap">
        <button
          v-if="canLeft"
          class="menu-arrow left"
          type="button"
          aria-label="向左查看更多菜单"
          @click="scrollMenu(-1)"
        >‹</button>

        <nav
          ref="menuEl"
          class="menu"
          :class="{ dragging }"
          @wheel="onWheel"
          @scroll="updateArrows"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @pointerleave="onPointerUp"
        >
          <a
            v-for="item in MENUS"
            :key="item.key"
            href="javascript:;"
            class="menu-item"
            :class="{ active: item.key === current }"
            @click="go(item)"
          >
            {{ item.label }}
            <i class="bar"></i>
          </a>
        </nav>

        <button
          v-if="canRight"
          class="menu-arrow right"
          type="button"
          aria-label="向右查看更多菜单"
          @click="scrollMenu(1)"
        >›</button>
      </div>

      <!-- 右侧：搜索入口 + 后台入口 + 登录态 -->
      <div class="side">
        <button class="icon-btn" type="button" title="展开搜索" @click="emit('focus-search')">🔍</button>

        <!-- 后台管理系统入口：进 /admin/login，视觉上跟前台的「验牌入城」区分开 -->
        <button class="admin-btn" type="button" title="进入后台管理系统" @click="router.push('/admin/login')">
          <i class="glyph">⚙</i>
          <span>后台管理系统</span>
        </button>

        <template v-if="shell.user">
          <span class="who" :title="`当前登录：${shell.user}`">
            <i class="dot">🏮</i>{{ shell.user }}
          </span>
          <button class="ghost-btn" type="button" @click="logout">缴牌</button>
        </template>
        <button v-else class="enter-btn" type="button" @click="router.push('/login')">
          验牌入城
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { logout, shell } from '../../store/shell'

const props = defineProps({
  /** 当前高亮的菜单 key；不传就从路由 meta.nav 取 */
  active: { type: String, default: '' },
  /** 页面已滚动，导航栏加深底色 */
  solid: { type: Boolean, default: false }
})

const emit = defineEmits(['focus-search'])

const router = useRouter()
const route = useRoute()

// 高亮优先级：外部传的 active > 路由 meta.nav > 首页
const current = computed(() => props.active || route.meta?.nav || 'home')

const MENUS = [
  { key: 'home', label: '首页', path: '/' },
  { key: 'series', label: '剧集', path: '/series' },
  { key: 'case', label: '案卷', path: '/cases' },
  { key: 'relations', label: '人物关系', path: '/relations' },
  { key: 'games', label: '小游戏', path: '/games' },
  { key: 'likes', label: '我的喜欢', path: '/likes' },
  { key: 'member', label: '探案会员中心', path: '/member' },
  { key: 'rank', label: '悬案榜', path: '/rank' },
  { key: 'about', label: '关于', path: '/about' }
]

/* ── 导航横向滚动：滚轮 / 箭头 / 拖拽都能翻到被遮住的菜单 ── */
const menuEl = ref(null)
const canLeft = ref(false)
const canRight = ref(false)
const dragging = ref(false)
let dragStartX = 0
let dragStartScroll = 0
let dragMoved = false
let resizeObserver = null

/** 根据当前滚动位置更新左右箭头显示状态 */
function updateArrows() {
  const el = menuEl.value
  if (!el) return
  canLeft.value = el.scrollLeft > 2
  canRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
}

/** 垂直滚轮映射为菜单横向滚动；到两端时把滚动交还给页面 */
function onWheel(e) {
  const el = menuEl.value
  if (!el) return
  const max = el.scrollWidth - el.clientWidth
  if (max <= 0) return
  const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX
  if ((delta < 0 && el.scrollLeft <= 0) || (delta > 0 && el.scrollLeft >= max - 1)) return
  e.preventDefault()
  el.scrollLeft += delta
}

/** 点击左右箭头平滑滚动一屏 */
function scrollMenu(dir) {
  const el = menuEl.value
  if (!el) return
  el.scrollBy({ left: dir * Math.max(220, el.clientWidth * 0.75), behavior: 'smooth' })
}

/* 按住拖拽滑动 */
function onPointerDown(e) {
  if (e.button !== 0 || !menuEl.value) return
  dragging.value = true
  dragMoved = false
  dragStartX = e.clientX
  dragStartScroll = menuEl.value.scrollLeft
}
function onPointerMove(e) {
  if (!dragging.value || !menuEl.value) return
  const dx = e.clientX - dragStartX
  if (Math.abs(dx) > 4) dragMoved = true
  menuEl.value.scrollLeft = dragStartScroll - dx
}
function onPointerUp() {
  dragging.value = false
}

onMounted(() => {
  nextTick(updateArrows)
  window.addEventListener('resize', updateArrows)
  if (menuEl.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateArrows)
    resizeObserver.observe(menuEl.value)
    Array.from(menuEl.value.children).forEach((child) => resizeObserver.observe(child))
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateArrows)
  resizeObserver?.disconnect()
})

function go(item) {
  // 拖拽过程中抬起鼠标会触发 click，这里吞掉，避免误跳转
  if (dragMoved) {
    dragMoved = false
    return
  }
  if (route.path === item.path) {
    // 已经在目标页，再点一次就当"回到顶部"
    document.querySelector('.scroller, .home')?.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  router.push(item.path)
}
</script>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 20;
  background: linear-gradient(180deg, rgba(7, 9, 15, 0.72), rgba(7, 9, 15, 0.35));
  border-bottom: 1px solid rgba(216, 176, 106, 0.12);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: background 0.35s, border-color 0.35s, box-shadow 0.35s;
}
.nav.solid {
  background: linear-gradient(180deg, rgba(7, 9, 15, 0.94), rgba(7, 9, 15, 0.82));
  border-bottom-color: rgba(216, 176, 106, 0.26);
  box-shadow: 0 10px 34px rgba(0, 0, 0, 0.55);
}

.nav-inner {
  max-width: 1200px;
  margin: 0 auto;
  height: 68px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  gap: 26px;
}

/* 品牌 */
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  flex-shrink: 0;
}
.brand-seal {
  width: 38px;
  height: 38px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #ffe6cf;
  background: radial-gradient(circle at 35% 30%, #d94a42, var(--cinnabar) 62%, #8e2222);
  box-shadow: 0 6px 16px rgba(194, 58, 58, 0.42), inset 0 0 8px rgba(0, 0, 0, 0.35);
  transform: rotate(-6deg);
  transition: transform 0.4s;
}
.brand:hover .brand-seal { transform: rotate(6deg) scale(1.06); }
.brand-text { display: flex; flex-direction: column; line-height: 1.25; }
.brand-text strong {
  font-size: 21px;
  letter-spacing: 4px;
  color: var(--paper);
  text-shadow: 0 0 14px rgba(143, 179, 217, 0.4);
  font-weight: 400;
}
.brand-text em {
  font-style: normal;
  font-size: 11px;
  letter-spacing: 3px;
  color: rgba(216, 176, 106, 0.75);
}

/* 主导航 */
.menu-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}
.menu {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  cursor: grab;
}
.menu::-webkit-scrollbar { display: none; }
.menu.dragging { cursor: grabbing; user-select: none; }

/* 溢出时两侧的翻页箭头，点一下滚动一屏 */
.menu-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  width: 28px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  font-family: inherit;
  font-size: 26px;
  line-height: 1;
  color: var(--gold);
  cursor: pointer;
  opacity: 0.75;
  transition: color 0.25s, opacity 0.25s;
}
.menu-arrow.left {
  left: -10px;
  background: linear-gradient(90deg, rgba(7, 9, 15, 0.96) 45%, rgba(7, 9, 15, 0));
  border-radius: 6px 0 0 6px;
}
.menu-arrow.right {
  right: -10px;
  background: linear-gradient(270deg, rgba(7, 9, 15, 0.96) 45%, rgba(7, 9, 15, 0));
  border-radius: 0 6px 6px 0;
}
.menu-arrow:hover { color: #fff; opacity: 1; }

.menu-item {
  position: relative;
  padding: 8px 16px;
  font-size: 15px;
  letter-spacing: 3px;
  color: rgba(232, 226, 212, 0.62);
  text-decoration: none;
  white-space: nowrap;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  transition: color 0.28s;
}
.menu-item:hover { color: var(--paper); }
.menu-item.active { color: var(--gold); text-shadow: 0 0 12px rgba(216, 176, 106, 0.5); }
.menu-item .bar {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 0;
  height: 2px;
  transform: translateX(-50%);
  background: linear-gradient(90deg, transparent, var(--gold), transparent);
  transition: width 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.menu-item.active .bar { width: 78%; }

/* 右侧 */
.side {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  border: 1px solid rgba(216, 176, 106, 0.22);
  background: rgba(7, 9, 15, 0.4);
  color: var(--paper);
  font-size: 15px;
  cursor: pointer;
  transition: border-color 0.25s, box-shadow 0.25s, transform 0.2s;
}
.icon-btn:hover {
  border-color: var(--gold);
  box-shadow: 0 0 14px rgba(216, 176, 106, 0.3);
  transform: translateY(-1px);
}

.who {
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 150px;
  padding: 6px 12px;
  font-size: 14px;
  letter-spacing: 1px;
  color: var(--paper);
  border: 1px solid rgba(216, 176, 106, 0.25);
  border-radius: 5px;
  background: rgba(216, 176, 106, 0.06);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.who .dot { font-style: normal; font-size: 13px; }

/* 后台入口：冷色描边 + 金属微光，和朱砂色的「验牌入城」分开 */
.admin-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 15px;
  font-family: inherit;
  font-size: 13.5px;
  letter-spacing: 2px;
  color: rgba(200, 220, 242, 0.86);
  background: linear-gradient(160deg, rgba(43, 68, 99, 0.5), rgba(16, 26, 40, 0.62));
  border: 1px solid rgba(143, 179, 217, 0.34);
  border-radius: 5px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: color 0.25s, border-color 0.25s, box-shadow 0.3s, transform 0.2s;
}
.admin-btn .glyph {
  font-style: normal;
  font-size: 13px;
  opacity: 0.85;
  transition: transform 0.5s;
}
.admin-btn:hover {
  color: #eaf2fb;
  border-color: var(--gold);
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(43, 68, 99, 0.6), 0 0 16px rgba(216, 176, 106, 0.22);
}
.admin-btn:hover .glyph { transform: rotate(120deg); }
/* 扫过一道微光，别太抢戏 */
.admin-btn::after {
  content: "";
  position: absolute;
  top: 0;
  left: -70%;
  width: 45%;
  height: 100%;
  background: linear-gradient(105deg, transparent, rgba(216, 232, 250, 0.22), transparent);
  transform: skewX(-20deg);
  transition: left 0.6s ease;
}
.admin-btn:hover::after { left: 130%; }

.ghost-btn,
.enter-btn {
  padding: 7px 18px;
  border-radius: 5px;
  font-family: inherit;
  font-size: 14px;
  letter-spacing: 3px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.3s, border-color 0.25s, color 0.25s;
}

.ghost-btn {
  border: 1px solid rgba(143, 179, 217, 0.3);
  background: transparent;
  color: rgba(232, 226, 212, 0.75);
}
.ghost-btn:hover {
  border-color: var(--cinnabar);
  color: #f0a49c;
  box-shadow: 0 0 14px rgba(194, 58, 58, 0.32);
}

.enter-btn {
  border: 1px solid rgba(216, 176, 106, 0.5);
  background: linear-gradient(160deg, #b03535 0%, var(--cinnabar) 48%, #8e2424 100%);
  color: #ffe9cf;
  box-shadow: 0 6px 18px rgba(194, 58, 58, 0.32);
}
.enter-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 26px rgba(194, 58, 58, 0.48);
}

@media (max-width: 860px) {
  .nav-inner { gap: 14px; padding: 0 14px; }
  .brand-text em { display: none; }
  .menu-item { padding: 8px 10px; letter-spacing: 2px; }
  .who { display: none; }
  /* 窄屏只留齿轮图标，别把导航挤爆 */
  .admin-btn span { display: none; }
  .admin-btn { padding: 8px 10px; }
}

@media (max-width: 560px) {
  .brand-text { display: none; }
  .ghost-btn, .enter-btn { padding: 7px 12px; letter-spacing: 1px; }
}
</style>
