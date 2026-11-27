<template>
  <div class="switcher">
    <!-- 展开面板 -->
    <transition name="pop">
      <section v-if="open" class="panel" @click.stop>
        <header class="p-head">
          <div>
            <h3 class="p-title">更幕换景</h3>
            <p class="p-sub">选一处夜色，铺作探案录的底幕</p>
          </div>
          <button class="p-close" type="button" aria-label="收起" @click="open = false">✕</button>
        </header>

        <div class="themes">
          <button
            v-for="b in BACKGROUNDS"
            :key="b.id"
            class="theme"
            :class="{ on: b.id === backgroundId }"
            type="button"
            @click="pick(b)"
          >
            <span class="thumb" :class="'thumb-' + b.id" :style="thumbStyle(b)">
              <span v-if="b.id === 'original'" class="thumb-moon"></span>
              <span class="thumb-check">✓</span>
            </span>
            <span class="t-name">{{ b.name }}</span>
            <span class="t-desc">{{ b.desc }}</span>
          </button>
        </div>

        <footer class="p-foot">当前底幕：<b>{{ currentBackground.name }}</b> · 已自动记住</footer>
      </section>
    </transition>

    <!-- 悬浮入口 -->
    <button
      class="fab"
      :class="{ open }"
      type="button"
      :title="'切换背景 · 当前：' + currentBackground.name"
      @click.stop="open = !open"
    >
      <span class="fab-dot" :style="{ background: currentBackground.accent }"></span>
      <span class="fab-text">背景</span>
      <span class="fab-arrow">{{ open ? '▾' : '▴' }}</span>
    </button>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import {
  BACKGROUNDS,
  backgroundId,
  currentBackground,
  setBackground
} from '../store/background'
import { showToast } from '../store/shell'

const open = ref(false)

function pick(b) {
  setBackground(b.id)
  showToast(`底幕已换作「${b.name}」。`)
}

/** 点面板外收起 */
function onDocClick(e) {
  if (open.value && !e.target.closest('.switcher')) open.value = false
}
onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))

/** 图片主题用真图做缩略图；原背景用 CSS 画个月色剪影 */
function thumbStyle(b) {
  if (b.image) return { backgroundImage: `url(${b.image})` }
  return null
}
</script>

<style scoped>
.switcher {
  position: fixed;
  right: 22px;
  bottom: 22px;
  z-index: 60;
  font-family: "Kaiti SC", "KaiTi", "STKaiti", "Noto Serif SC", serif;
}

/* ── 悬浮入口 ───────────────────────────────── */
.fab {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-left: auto;
  padding: 9px 16px;
  font-family: inherit;
  font-size: 13px;
  letter-spacing: 2px;
  color: rgba(232, 226, 212, 0.9);
  border: 1px solid rgba(216, 176, 106, 0.4);
  border-radius: 24px;
  background: rgba(12, 17, 28, 0.9);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55), 0 0 16px rgba(216, 176, 106, 0.12);
  backdrop-filter: blur(8px);
  cursor: pointer;
  transition: border-color 0.25s, transform 0.2s, box-shadow 0.3s;
}
.fab:hover {
  border-color: var(--gold);
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6), 0 0 22px rgba(216, 176, 106, 0.25);
}
.fab-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 10px currentColor;
}
.fab-arrow { font-size: 10px; color: rgba(216, 176, 106, 0.8); }

/* ── 面板 ───────────────────────────────────── */
.panel {
  position: absolute;
  right: 0;
  bottom: 54px;
  width: 360px;
  padding: 18px;
  border: 1px solid rgba(216, 176, 106, 0.4);
  border-radius: 12px;
  background:
    radial-gradient(120% 90% at 90% 0%, rgba(216, 176, 106, 0.1), transparent 55%),
    rgba(9, 12, 20, 0.97);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7), 0 0 36px rgba(216, 176, 106, 0.12);
  backdrop-filter: blur(12px);
}
.p-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 16px; }
.p-title { margin: 0; font-size: 18px; font-weight: 400; letter-spacing: 4px; color: var(--paper); }
.p-sub { margin: 6px 0 0; font-size: 12px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.7); }
.p-close {
  padding: 2px 6px; font-family: inherit; font-size: 14px;
  color: rgba(232, 226, 212, 0.5); border: 0; background: transparent; cursor: pointer;
  transition: color 0.25s;
}
.p-close:hover { color: #f0a49c; }

.themes {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}
.theme {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  text-align: left;
  font-family: inherit;
  border: 1px solid rgba(216, 176, 106, 0.18);
  border-radius: 8px;
  background: rgba(18, 26, 43, 0.6);
  cursor: pointer;
  transition: border-color 0.25s, box-shadow 0.25s, transform 0.2s;
}
.theme:hover { border-color: rgba(216, 176, 106, 0.5); transform: translateY(-2px); }
.theme.on { border-color: var(--gold); box-shadow: 0 0 16px rgba(216, 176, 106, 0.25); }

.thumb {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 5px;
  overflow: hidden;
  background-color: #0a0e18;
  background-size: cover;
  background-position: center;
}
/* 原背景缩略图：月色 + 远山剪影，纯 CSS */
.thumb-original {
  background:
    radial-gradient(circle at 72% 28%, rgba(244, 236, 216, 0.95) 0 7%, rgba(244, 236, 216, 0.25) 8% 12%, transparent 13%),
    linear-gradient(180deg, #1a2942 0%, #0e1626 55%, #0a0f1b 100%);
}
.thumb-moon {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 42%;
  background: linear-gradient(180deg, transparent, #0b1120);
  clip-path: polygon(0 60%, 18% 30%, 36% 52%, 55% 22%, 74% 48%, 100% 28%, 100% 100%, 0 100%);
}
.thumb-check {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 19px;
  height: 19px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #ffe9cf;
  background: rgba(194, 58, 58, 0.9);
  border-radius: 50%;
  opacity: 0;
  transform: scale(0.6);
  transition: opacity 0.25s, transform 0.25s;
}
.theme.on .thumb-check { opacity: 1; transform: scale(1); }

.t-name { margin-top: 4px; font-size: 14px; letter-spacing: 2px; color: var(--paper); }
.theme.on .t-name { color: var(--gold); }
.t-desc { font-size: 11px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.62); }

.p-foot {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(216, 176, 106, 0.14);
  font-size: 12px;
  letter-spacing: 1px;
  color: rgba(232, 226, 212, 0.55);
}
.p-foot b { color: var(--gold); font-weight: 400; }

/* 面板弹出动画 */
.pop-enter-active, .pop-leave-active { transition: opacity 0.2s, transform 0.2s; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(8px) scale(0.97); }

@media (max-width: 560px) {
  .switcher { right: 14px; bottom: 14px; }
  .panel { width: min(340px, calc(100vw - 28px)); }
}
</style>
