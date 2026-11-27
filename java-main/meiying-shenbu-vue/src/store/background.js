/**
 * 背景主题（无后端，纯前端演示）
 *
 * 默认 original —— 就是项目原本那套 CSS 氛围场景（月亮 / 远山 / 飘雾 / 粒子），
 * 所以当存储里没有值时，页面看起来和从前一模一样。
 * 其余几套是 AI 生成的古风夜景图，作为整站氛围底图叠在内容层下面。
 *
 * 当前选择落到 localStorage，刷新 / 换页都记得住。
 */

import { computed, ref, watch } from 'vue'

const KEY = 'myss_bg'

/** 所有可选背景。原背景排第一，保证默认不变。 */
export const BACKGROUNDS = [
  {
    id: 'original',
    name: '夜巡长安',
    desc: '原背景 · 月照古城',
    image: '',
    accent: '#d8b06a'
  },
  {
    id: 'snow',
    name: '雪夜归人',
    desc: '大雪封城，灯火不灭',
    image: '/images/bg-snow.png',
    accent: '#9fc4e8'
  },
  {
    id: 'bamboo',
    name: '竹海月影',
    desc: '深篁幽径，月色穿林',
    image: '/images/bg-bamboo.png',
    accent: '#7fc9a8'
  },
  {
    id: 'maple',
    name: '雨夜枫林',
    desc: '红枫沾雨，古刹藏锋',
    image: '/images/bg-maple.png',
    accent: '#d8786b'
  },
  {
    id: 'desert',
    name: '大漠孤烟',
    desc: '丝路驼铃，沙海月明',
    image: '/images/bg-desert.png',
    accent: '#d8a860'
  }
]

function read() {
  try {
    const id = localStorage.getItem(KEY)
    return BACKGROUNDS.some((b) => b.id === id) ? id : 'original'
  } catch {
    return 'original'
  }
}

export const backgroundId = ref(read())

/** 当前背景对象 */
export const currentBackground = computed(
  () => BACKGROUNDS.find((b) => b.id === backgroundId.value) || BACKGROUNDS[0]
)

/** 是否用的是原背景（用于让 BackgroundScene 保留纯 CSS 氛围层） */
export const isOriginalBg = computed(() => backgroundId.value === 'original')

/** 切换背景 */
export function setBackground(id) {
  if (!BACKGROUNDS.some((b) => b.id === id)) return
  backgroundId.value = id
}

watch(backgroundId, (id) => {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* 隐私模式写不进去，忽略 */
  }
})
