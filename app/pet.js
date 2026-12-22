const TEAR = '#5aa9ff'
// The food bowl: kibble (k) in a bowl (b, B). It empties while the pet eats a new contribution, and stands empty when it's hungry
const BOWL = {
  full: ['..k.kk..', '.kkkkkk.', 'bbbbbbbb', '.bbbbbb.', '..BBBB..'],
  half: ['........', '..kk.k..', 'bbbbbbbb', '.bbbbbb.', '..BBBB..'],
  empty: ['........', '........', 'bbbbbbbb', '.bbbbbb.', '..BBBB..'],
}
const BOWL_COLORS = { k: '#a0612c', b: '#4a90d9', B: '#2f6aa8' }

const pet = document.getElementById('pet')
const scene = document.getElementById('scene')
const stage = document.getElementById('stage')
const bubble = document.getElementById('bubble')
const food = document.getElementById('food')
const ctx = pet.getContext('2d')
const sceneCtx = scene.getContext('2d')
const foodCtx = food.getContext('2d')
let state = { stage: 'none', size: 1, satiety: 3 }
let skin = {} // The custom look per stage (see skin.js); stages without one use the default sprite
let blink = false
let eating = false, hopping = false, feedTimer, hopTimer, tapTimer, lastGreeting
let tick = 0 // Animation frame of the scene
let bubbleTimer

// Faces: each eye is two cells tall (e on top, E below)
function drawFace(rows, colors) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== 'E') return
    if (state.mood === 'happy') { // ^ ^ smiling eyes
      px(ctx, x, y, colors.y)
      px(ctx, x - 1, y, colors.o)
      px(ctx, x + 1, y, colors.o)
    } else if (state.mood === 'sad') { // Drooping eyes, a tear under the left eye
      px(ctx, x, y - 1, colors.y)
      if (x < 8) px(ctx, x, y + 1, TEAR)
    } else if (blink) {
      px(ctx, x, y - 1, colors.y)
    }
  }))
}

// A custom drawing: its own colors; eye cells close when blinking (they take the color of the cell above)
function drawCustom({ pixels, eyes }, hatched) {
  pixels.forEach((color, i) => color && px(ctx, i % 16, i >> 4, color))
  if (!(hatched && blink)) return
  for (const i of eyes) pixels[i - 16] ? px(ctx, i % 16, i >> 4, pixels[i - 16]) : ctx.clearRect(i % 16, i >> 4, 1, 1)
}

const isHatched = () => state.stage === 'baby' || state.stage === 'adult'

// Mood and fur only show once it has hatched
function drawBackground() {
  scene.hidden = !state.weather
  drawScene(sceneCtx, isHatched() ? state : { weather: state.weather }, tick)
}

function drawBowl(fill) {
  foodCtx.clearRect(0, 0, 8, 5)
  paint(foodCtx, BOWL[fill], BOWL_COLORS)
}

function draw() {
  const hatched = isHatched()
  const colors = { ...COLORS, ...(hatched && FUR[state.fur]) }
  const rows = SPRITES[state.stage]
  const custom = skin[state.stage === 'none' ? 'egg' : state.stage]
  ctx.clearRect(0, 0, 16, 16)
  if (custom) {
    drawCustom(custom, hatched)
  } else {
    paint(ctx, rows, colors)
    if (hatched) drawFace(rows, colors)
  }
  const cell = 3 + state.size // Lv1..5 → 4..8px per pixel
  // Everything uses the pet's pixel size, so the scene grows with it. The bowl stands in the 4 columns beside the pet plus
  // the 2 empty ones next to its body, so it's drawn a little smaller to fit
  const bowl = Math.floor((6 * cell) / 8)
  for (const [el, w, h, size] of [[stage, 24, 20, cell], [pet, 16, 16, cell], [food, 8, 5, bowl]]) {
    Object.assign(el.style, { width: `${w * size}px`, height: `${h * size}px` })
  }
  pet.style.marginBottom = food.style.bottom = `${cell}px` // Feet on the grass
  // A custom drawing has no body colors to swap, so its fur shows as a filter over the whole pet (see index.html)
  const fur = custom && hatched && state.fur !== 'normal' && `fur-${state.fur}`
  pet.className = [state.stage, state.satiety < 3 && 'hungry', hatched && state.mood, state.weather, fur, hopping && 'hop', eating && 'eating'].filter(Boolean).join(' ')
  if (!eating) {
    food.hidden = state.satiety >= 3
    drawBowl('empty')
  }
  drawBackground()
}

function say(text, ms = 5000) {
  bubble.textContent = text
  bubble.hidden = false
  clearTimeout(bubbleTimer)
  if (ms) bubbleTimer = setTimeout(() => (bubble.hidden = true), ms)
}

// Only what the scene can't show: how old and big it is, and how full. The index change is in the right-click menu
function status() {
  if (state.stage === 'none') return '還沒有交易紀錄\n按右鍵 → 匯入 CSV'
  return `第 ${state.age} 天 · Lv${state.size}\n${'🍚'.repeat(state.satiety)}${'・'.repeat(3 - state.satiety)}`
}

// A new contribution, from any source (sync, import, a recurring plan, a hand edit), is shown as eating, not as a message
function feed() {
  const frames = ['full', 'full', 'half', 'half', 'empty']
  let i = 0
  const next = () => {
    if (i === frames.length) {
      clearInterval(feedTimer)
      eating = false
      return draw()
    }
    drawBowl(frames[i++])
  }
  clearInterval(feedTimer)
  eating = true
  food.hidden = false
  next()
  draw()
  feedTimer = setInterval(next, 500)
}

const pick = list => {
  const lines = [...new Set(list)]
  const choices = lines.length > 1 ? lines.filter(line => line !== lastGreeting) : lines // Not the same line twice in a row
  return (lastGreeting = choices[Math.floor(Math.random() * choices.length)])
}

// What the pet says when tapped, or nothing if the user turned talking off: a random line from the built-in ones (which fit
// the time of day and its hunger) and the user's own, whichever are on in the settings. An egg can't talk, it only stirs
function greeting() {
  const { talk = true, builtinLines = true, lines = [] } = state.speech ?? {}
  if (!talk) return null
  if (state.stage === 'egg') return pick(['（蛋輕輕晃了一下）', '喀…喀…', '（裡面好像有動靜）', '（蛋暖暖的）'])
  const h = new Date().getHours()
  const builtin = [
    h >= 5 && h < 11 ? '早安！' : h >= 11 && h < 17 ? '午安～' : h >= 17 && h < 23 ? '晚上好～' : '這麼晚還沒睡？',
    '嗨！', '你來啦～', '摸摸頭～', '嘿嘿', '今天也一起慢慢長大', '有你在真好',
    ...(state.satiety < 3 ? ['肚子有點餓…', '想吃飯了 🍚', '肚子咕嚕咕嚕叫'] : []),
    ...(state.stage === 'adult' ? ['我已經長大了！'] : []),
  ]
  return pick([...(builtinLines ? builtin : []), ...lines]) ?? null
}

function hop() {
  clearTimeout(hopTimer)
  hopping = true
  draw()
  hopTimer = setTimeout(() => { hopping = false; draw() }, 450)
}

// A tap: the pet hops and says something; a second tap within 3 seconds shows its status; a tap on an open bubble closes it
function tap() {
  if (tapTimer) {
    clearTimeout(tapTimer)
    tapTimer = null
    return say(status())
  }
  if (!bubble.hidden) return (bubble.hidden = true)
  if (state.stage === 'none') return say(status())
  const line = greeting()
  if (line) say(line, 3000)
  hop()
  tapTimer = setTimeout(() => (tapTimer = null), 3000)
}

window.nestegg.onState(s => {
  if (s.error) return say(`⚠️ 帳本讀取失敗\n${s.error}`, 0)
  // Hide the bubble once the error is resolved or the "no trades yet" hint no longer applies
  if (bubble.textContent.startsWith('⚠️') || (state.stage === 'none' && s.stage !== 'none')) bubble.hidden = true
  const first = state.age === undefined
  const fed = !first && s.buys > state.buys
  state = s
  draw()
  if (first && s.stage === 'none') say(status(), 0)
  if (fed) feed()
})

window.nestegg.onSay(text => say(text ?? status(), 8000)) // null = show the current status

const useSkin = s => { skin = s ?? {}; draw() }
window.nestegg.skin().then(useSkin)
window.nestegg.onSkin(useSkin)

// Drag vs click: it's a drag only after moving more than 3px
let grab = null
pet.addEventListener('pointerdown', e => {
  if (e.button !== 0) return
  grab = { x: e.clientX, y: e.clientY, sx: e.screenX, sy: e.screenY, moved: false }
  pet.setPointerCapture(e.pointerId)
})
pet.addEventListener('pointermove', e => {
  if (!grab) return
  if (!(e.buttons & 1)) return (grab = null) // Don't let the pet stick to the cursor if a pointerup was missed
  if (Math.abs(e.screenX - grab.sx) + Math.abs(e.screenY - grab.sy) > 3) grab.moved = true
  if (grab.moved) window.nestegg.moveTo(e.screenX - grab.x, e.screenY - grab.y)
})
pet.addEventListener('pointerup', () => {
  if (grab && !grab.moved) tap()
  if (grab?.moved) window.nestegg.drop()
  grab = null
})

// Only take clicks when the mouse is over the pet (or dragging); transparent areas pass clicks through
let solid = false
document.addEventListener('mousemove', e => {
  const over = !!grab || e.target === pet
  if (over !== solid) window.nestegg.setSolid((solid = over))
})

setInterval(() => {
  if (state.stage === 'egg' || state.stage === 'none' || state.mood === 'happy') return
  blink = true
  draw()
  setTimeout(() => { blink = false; draw() }, 150)
}, 4000)

setInterval(() => {
  tick++
  drawBackground()
}, 300)

draw()
