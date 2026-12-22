// The scene behind the pet, 24×20 pixels: the sky shows the weather, the garden the mood and the glints the fur, so the
// pet never has to spell them out. Also the two drawing helpers it shares with pet.js.
const px = (c, x, y, color) => { c.fillStyle = color; c.fillRect(x, y, 1, 1) }
const paint = (c, rows, colors, x0 = 0, y0 = 0) => rows.forEach((row, y) => [...row].forEach((ch, x) => colors[ch] && px(c, x0 + x, y0 + y, colors[ch])))

const GROUND = 16 // First grass row
// sky: upper and lower half; cloud: body and underside; grass: blades and soil side
const WEATHER = {
  sunny: { sky: ['#b5e0ff', '#d6efff'], cloud: { c: '#ffffff', k: '#e2f1fc' }, grass: ['#8fd16f', '#76bb58'] },
  rain: { sky: ['#9fb0c2', '#b9c6d3'], cloud: { c: '#dfe6ed', k: '#8494a6' }, grass: ['#7dba6b', '#679f57'] },
  typhoon: { sky: ['#5d6a7c', '#78869a'], cloud: { c: '#8e9bac', k: '#465364' }, grass: ['#5f9259', '#4c7a49'] },
}
const SUN = [
  '...r...',
  '.r.u.r.',
  '..uuu..',
  'ruuuuur',
  '..uuu..',
  '.r.u.r.',
  '...r...',
]
const SUN_COLORS = { u: '#ffcf33', r: '#ff9f1c' }
const CLOUD = [
  '..ccc...',
  '.cccccc.',
  'cccccccc',
  '.kkkkkk.',
]
// Garden plants, standing on the grass. g = stem, f = petal, c = center
const FLOWER = {
  happy: ['.f.', 'fcf', '.f.', '.g.', 'gg.'],
  calm: ['...', '...', 'g.g', '.g.', '.g.'],
  sad: ['...', '.gg', '.g.f', '.g.', '.g.'],
}
const FLOWER_COLORS = {
  happy: [{ f: '#ff7fa5', c: '#ffe36b', g: '#3f8f4a' }, { f: '#ffffff', c: '#ffb703', g: '#3f8f4a' }],
  calm: [{ g: '#3f8f4a' }, { g: '#3f8f4a' }],
  sad: [{ f: '#9a7f63', g: '#6b7a4a' }, { f: '#9a7f63', g: '#6b7a4a' }],
}
const HEART = ['h.h', 'hhh', '.h.']
const STAR = ['.s.', 'sss', '.s.']
const RAINDROP = '#4f9df0'

// weather decides whether there is a scene at all; mood and fur are null for an egg or without prices
function drawScene(c, { weather, mood, fur }, tick) {
  c.clearRect(0, 0, 24, 20)
  if (!weather) return
  const { sky, cloud, grass } = WEATHER[weather]
  const fill = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
  fill(sky[0], 0, 0, 24, 8)
  fill(sky[1], 0, 8, 24, 8)
  if (weather === 'sunny') {
    paint(c, SUN, SUN_COLORS, 1, 0)
    paint(c, CLOUD, cloud, 15, 1)
  } else {
    for (const [x, y] of [[-1, 1], [8, 0], [17, 1]]) paint(c, CLOUD, cloud, x, y)
    // Rain falls from the clouds to the grass; a typhoon is denser, slanted, and streaked with wind
    const storm = weather === 'typhoon'
    for (let x = 1, i = 0; x < (storm ? 28 : 24); x += storm ? 2 : 4, i++) {
      const y = 5 + ((tick * (storm ? 2 : 1) + i * 5) % 11)
      px(c, storm ? x - (y >> 2) : x, y, RAINDROP)
      px(c, storm ? x - ((y - 1) >> 2) : x, y - 1, RAINDROP)
    }
    if (storm) for (const [y, shift] of [[7, 0], [12, 13]]) fill('#c4cedb', ((tick * 2 + shift) % 32) - 6, y, 5, 1)
  }
  fill(grass[0], 0, GROUND, 24, 4)
  fill(grass[1], 0, GROUND + 2, 24, 2)
  for (const x of [1, 5, 9, 14, 18, 22]) px(c, x, GROUND - 1, grass[0])

  if (mood) {
    FLOWER_COLORS[mood].forEach((colors, i) => paint(c, FLOWER[mood], colors, i ? 20 : 1, GROUND - 4))
    if (mood === 'happy') { // Hearts float up on both sides
      for (const [x, shift] of [[0, 0], [21, 3]]) paint(c, HEART, { h: '#ff6b8b' }, x, 10 - ((tick >> 1) + shift) % 6)
    } else if (mood === 'sad') { // Gloom hangs over it
      for (const [x, h] of [[8, 2], [10, 4], [12, 3], [14, 4], [16, 2]]) fill('#4a5a86', x, 0, 1, h)
    }
  }
  if (fur === 'shiny') { // Stars twinkle in turn
    for (const [i, [x, y]] of [[19, 6], [2, 7], [10, 0], [21, 12]].entries()) {
      if ((tick >> 1) % 4 === i) paint(c, STAR, { s: '#ffdf5d' }, x, y)
      else px(c, x + 1, y + 1, '#fff3b8')
    }
  } else if (fur === 'dull') { // Dust drifts down
    for (const [i, x] of [2, 6, 18, 21].entries()) px(c, x, 6 + ((tick >> 1) + i * 3) % 9, '#8b8072')
  }
  for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) { // Rounded corners
    for (const [cx, cy] of [[x, y], [23 - x, y], [x, 19 - y], [23 - x, 19 - y]]) c.clearRect(cx, cy, 1, 1)
  }
}
