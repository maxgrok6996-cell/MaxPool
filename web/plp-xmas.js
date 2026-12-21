(function () {
  'use strict'

  var LEVEL_ID = 'xmasPub'
  var CARD_SIZE = 502
  var state = { hooked: false, cardReady: false, cardSkinned: false }

  function makeLevel(list) {
    var base = list.filter(function (l) { return l && l.levelID === 'moesPub' })[0] || list[0]
    var level = JSON.parse(JSON.stringify(base))
    level.levelID = LEVEL_ID
    level.index = 0
    level.rank = 1
    level.bet = 0
    level.fromCoins = 0
    level.fromWinnings = 0
    level.enabled = true
    level.isXmas = true
    return level
  }

  function ensureInjected(list) {
    if (!Array.isArray(list) || !list.length || typeof list[0] !== 'object') return list
    if (list[0] && list[0].levelID === LEVEL_ID) return list
    if (list.some(function (l) { return l && l.levelID === LEVEL_ID })) return list
    list.unshift(makeLevel(list))
    var EE = window.__PLP && window.__PLP.EE
    if (EE && Array.isArray(EE.Levels) && EE.Levels[0] !== LEVEL_ID) EE.Levels.unshift(LEVEL_ID)
    return list
  }

  window.__PLP_XMAS_PRE = ensureInjected

  function hookConfig() {
    var EE = window.__PLP && window.__PLP.EE
    if (!EE || !Array.isArray(EE.CFGLevels)) return false
    ensureInjected(EE.CFGLevels)
    if (Array.isArray(EE.Levels) && EE.Levels[0] !== LEVEL_ID) EE.Levels.unshift(LEVEL_ID)
    return true
  }

  function isXmasLevel(level) {
    return !!(level && level.levelID === LEVEL_ID)
  }
  window.__PLP_XMAS = { LEVEL_ID: LEVEL_ID, isXmasLevel: isXmasLevel }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image()
      img.onload = function () { resolve(img) }
      img.onerror = reject
      img.src = src
    })
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  function buildCardCanvas(img) {
    var c = document.createElement('canvas')
    c.width = CARD_SIZE
    c.height = CARD_SIZE
    var ctx = c.getContext('2d')
    ctx.save()
    roundRect(ctx, 6, 6, CARD_SIZE - 12, CARD_SIZE - 12, 34)
    ctx.clip()
    ctx.drawImage(img, 0, 0, CARD_SIZE, CARD_SIZE)
    ctx.restore()
    ctx.lineWidth = 12
    ctx.strokeStyle = '#7a0d12'
    roundRect(ctx, 6, 6, CARD_SIZE - 12, CARD_SIZE - 12, 34)
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#f2c14e'
    roundRect(ctx, 14, 14, CARD_SIZE - 28, CARD_SIZE - 28, 28)
    ctx.stroke()
    return c
  }

  function buildSignCanvas() {
    var w = 190
    var h = 210
    var c = document.createElement('canvas')
    c.width = w
    c.height = h
    var ctx = c.getContext('2d')
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    roundRect(ctx, 8, 12, w - 12, h - 16, 22)
    ctx.fill()
    var grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#c8202b')
    grad.addColorStop(1, '#7a0d12')
    ctx.fillStyle = grad
    roundRect(ctx, 4, 4, w - 14, h - 18, 22)
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = '#f2c14e'
    roundRect(ctx, 10, 10, w - 26, h - 30, 16)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(w / 2 - 5, 12, 70, 14, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#f2c14e'
    ctx.font = '900 26px Arial, sans-serif'
    ctx.fillText('LEVEL 0', w / 2 - 5, 52)
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 27px Arial, sans-serif'
    ctx.fillText('CHRISTMAS', w / 2 - 5, 92)
    ctx.fillStyle = '#1f7a3a'
    roundRect(ctx, 30, 120, w - 74, 50, 14)
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 32px Arial, sans-serif'
    ctx.fillText('FREE', w / 2 - 5, 147)
    return c
  }

  function prepareTextures(game) {
    if (state.cardReady || state.cardLoading) return
    state.cardLoading = true
    loadImage('/assets/xmas/xmas_card.png').then(function (img) {
      game.cache.addImage('xmas_card', null, buildCardCanvas(img))
      game.cache.addImage('xmas_sign', null, buildSignCanvas())
      state.cardReady = true
    }).catch(function () { state.cardLoading = false })
  }

  function findCarouselItem(root) {
    var found = null
    function walk(n, d) {
      if (found || !n || d > 12) return
      var kids = n.children || []
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] && kids[i].lvlIdx === 0 && kids[i].clbck) {
          found = kids[i]
          return
        }
      }
      for (var j = 0; j < kids.length; j++) walk(kids[j], d + 1)
    }
    walk(root, 0)
    return found
  }

  function skinCard(game) {
    if (!state.cardReady) return
    var item = state.cardItem
    if (!item || !item.parent) item = state.cardItem = findCarouselItem(game.world)
    if (!item || item.key === 'xmas_card') return
    item.loadTexture('xmas_card')
    var sign = item.children && item.children[0]
    if (sign) {
      sign.loadTexture('xmas_sign')
      sign.x = 20
      sign.y = -230
    }
  }

  function findCoinIcon(ls) {
    var t = ls.titelBetPlay
    if (!t || !t.parent) return null
    var best = null
    t.parent.children.forEach(function (c) {
      if (c === t || !c.frameName || typeof c.frameName !== 'string') return
      if (/coin|chip|currency|icon/i.test(c.frameName) && Math.abs(c.y - t.y) < 30) best = c
    })
    return best
  }

  function updatePlayButton(ls, EE) {
    var t = ls.titelBetPlay
    if (!t) return
    var xmas = isXmasLevel(ls.currentLevel || EE.currentLevel)
    var icon = state.coinIcon || (state.coinIcon = findCoinIcon(ls))
    if (xmas) {
      if (t.text !== 'FREE') {
        if (state.betX == null) state.betX = t.x
        t.text = 'FREE'
        if (icon) {
          state.iconX = state.iconX == null ? icon.x : state.iconX
          icon.visible = false
          t.x = state.betX - (state.betX - icon.x) / 2
        }
      }
    } else if (t.text === 'FREE') {
      t.text = String((ls.currentLevel && ls.currentLevel.bet) || 10)
      if (icon) icon.visible = true
      if (state.betX != null) t.x = state.betX
    }
  }

  var GIFT_COLORS = {
    blue: { light: '#5fa8ff', mid: '#1f5fd1', dark: '#0d2f78', ribbon: '#f2c14e', ribbonDark: '#b8861d' },
    red: { light: '#ff6b6b', mid: '#c8202b', dark: '#6e0a10', ribbon: '#f2c14e', ribbonDark: '#b8861d' },
    black: { light: '#55555f', mid: '#1c1c22', dark: '#050507', ribbon: '#f2c14e', ribbonDark: '#b8861d' },
  }

  function buildGiftCanvas(colorName, num) {
    var col = GIFT_COLORS[colorName]
    var S = 112
    var c = document.createElement('canvas')
    c.width = S
    c.height = S
    var ctx = c.getContext('2d')
    var fx = 16, fy = 34, fw = 66, fh = 64, dx = 16, dy = -14

    ctx.fillStyle = col.light
    ctx.beginPath()
    ctx.moveTo(fx, fy)
    ctx.lineTo(fx + dx, fy + dy)
    ctx.lineTo(fx + fw + dx, fy + dy)
    ctx.lineTo(fx + fw, fy)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = col.dark
    ctx.beginPath()
    ctx.moveTo(fx + fw, fy)
    ctx.lineTo(fx + fw + dx, fy + dy)
    ctx.lineTo(fx + fw + dx, fy + fh + dy)
    ctx.lineTo(fx + fw, fy + fh)
    ctx.closePath()
    ctx.fill()

    var g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh)
    g.addColorStop(0, col.light)
    g.addColorStop(0.45, col.mid)
    g.addColorStop(1, col.dark)
    ctx.fillStyle = g
    ctx.fillRect(fx, fy, fw, fh)

    var rw = 12
    var cx = fx + fw / 2
    ctx.fillStyle = col.ribbon
    ctx.fillRect(cx - rw / 2, fy, rw, fh)
    ctx.beginPath()
    ctx.moveTo(cx - rw / 2, fy)
    ctx.lineTo(cx - rw / 2 + dx, fy + dy)
    ctx.lineTo(cx + rw / 2 + dx, fy + dy)
    ctx.lineTo(cx + rw / 2, fy)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = col.ribbonDark
    var ry = fy + fh / 2
    ctx.beginPath()
    ctx.moveTo(fx + fw, ry - rw / 2)
    ctx.lineTo(fx + fw + dx, ry - rw / 2 + dy)
    ctx.lineTo(fx + fw + dx, ry + rw / 2 + dy)
    ctx.lineTo(fx + fw, ry + rw / 2)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = col.ribbon
    ctx.fillRect(fx, ry - rw / 2, fw, rw)

    var bx = cx + dx / 2
    var by = fy + dy / 2
    ctx.fillStyle = col.ribbon
    ctx.strokeStyle = col.ribbonDark
    ctx.lineWidth = 2.5
    ;[-1, 1].forEach(function (side) {
      ctx.beginPath()
      ctx.ellipse(bx + side * 13, by - 8, 14, 9, side * -0.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    })
    ctx.beginPath()
    ctx.arc(bx, by - 4, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = 'rgba(255,255,255,0.28)'
    ctx.fillRect(fx + 4, fy + 4, 6, fh - 8)

    if (num > 0) {
      var tx = fx + 18
      var ty = fy + fh - 17
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(tx, ty, 12, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#111111'
      ctx.font = '900 15px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(num), tx, ty + 1)
    }
    return c
  }

  function giftKey(game, colorName, num) {
    var key = 'xmas_gift_' + colorName + '_' + num
    if (!game.cache.checkImageKey(key)) game.cache.addImage(key, null, buildGiftCanvas(colorName, num))
    return key
  }

  function buildTableFx(w, h) {
    var c = document.createElement('canvas')
    c.width = w
    c.height = h
    var ctx = c.getContext('2d')

    ctx.save()
    ctx.globalAlpha = 0.1
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    for (var y = h * 0.2; y < h * 0.82; y += 70) {
      for (var x = w * 0.12 + ((y / 70) % 2) * 35; x < w * 0.88; x += 70) {
        for (var a = 0; a < 3; a++) {
          var ang = (a * Math.PI) / 3
          ctx.beginPath()
          ctx.moveTo(x - Math.cos(ang) * 9, y - Math.sin(ang) * 9)
          ctx.lineTo(x + Math.cos(ang) * 9, y + Math.sin(ang) * 9)
          ctx.stroke()
        }
      }
    }
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'italic 900 64px Georgia, serif'
    ctx.fillText('Merry Christmas', w / 2, h / 2)
    ctx.restore()

    function garland(x1, y1, x2, y2) {
      var len = Math.hypot(x2 - x1, y2 - y1)
      var steps = Math.max(2, Math.round(len / 12))
      ctx.lineCap = 'round'
      for (var i = 0; i <= steps; i++) {
        var t = i / steps
        var px = x1 + (x2 - x1) * t
        var py = y1 + (y2 - y1) * t
        ctx.fillStyle = i % 2 ? '#1f6b34' : '#2f8f47'
        ctx.beginPath()
        ctx.arc(px, py, 7, 0, Math.PI * 2)
        ctx.fill()
      }
      var bauble = Math.max(2, Math.round(len / 55))
      for (var j = 1; j < bauble; j++) {
        var bt = j / bauble
        var bx = x1 + (x2 - x1) * bt
        var by = y1 + (y2 - y1) * bt
        ctx.fillStyle = j % 2 ? '#c8202b' : '#f2c14e'
        ctx.beginPath()
        ctx.arc(bx, by, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.7)'
        ctx.beginPath()
        ctx.arc(bx - 2, by - 2, 2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    var ey = h * 0.035
    var ex = w * 0.022
    garland(w * 0.09, ey, w * 0.45, ey)
    garland(w * 0.55, ey, w * 0.91, ey)
    garland(w * 0.09, h - ey, w * 0.45, h - ey)
    garland(w * 0.55, h - ey, w * 0.91, h - ey)
    garland(ex, h * 0.15, ex, h * 0.85)
    garland(w - ex, h * 0.15, w - ex, h * 0.85)
    return c
  }

  var snow = { canvas: null, flakes: [] }

  function ensureSnow() {
    if (snow.canvas) return snow.canvas
    var c = document.createElement('canvas')
    c.setAttribute('aria-hidden', 'true')
    c.style.cssText = 'position:fixed;pointer-events:none;z-index:50;display:none;'
    document.body.appendChild(c)
    snow.canvas = c
    for (var i = 0; i < 140; i++) {
      snow.flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3, s: 0.0007 + Math.random() * 0.0016, d: Math.random() * Math.PI * 2 })
    }
    return c
  }

  function drawSnow(game, show) {
    var c = ensureSnow()
    if (!show) {
      if (c.style.display !== 'none') c.style.display = 'none'
      return
    }
    var rect = game.canvas.getBoundingClientRect()
    if (c.style.display !== 'block') c.style.display = 'block'
    c.style.left = rect.left + 'px'
    c.style.top = rect.top + 'px'
    c.style.width = rect.width + 'px'
    c.style.height = rect.height + 'px'
    var w = Math.round(rect.width)
    var h = Math.round(rect.height)
    if (c.width !== w || c.height !== h) {
      c.width = w
      c.height = h
    }
    var ctx = c.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    snow.flakes.forEach(function (f) {
      f.y += f.s
      f.d += 0.02
      if (f.y > 1.02) {
        f.y = -0.02
        f.x = Math.random()
      }
      var x = (f.x + Math.sin(f.d) * 0.006) * w
      ctx.beginPath()
      ctx.arc(x, f.y * h, f.r, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  var scene = { active: false, gifts: [], bgOrig: null, tableFx: null, skins: [] }

  var NOISE_N = 64
  var noiseGrid = null
  function noise2(x, y) {
    if (!noiseGrid) {
      noiseGrid = new Float32Array(NOISE_N * NOISE_N)
      var seed = 1337
      for (var i = 0; i < noiseGrid.length; i++) {
        seed = (seed * 16807) % 2147483647
        noiseGrid[i] = seed / 2147483647
      }
    }
    var xi = Math.floor(x), yi = Math.floor(y)
    var xf = x - xi, yf = y - yi
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
    function g(a, b) { return noiseGrid[(((b % NOISE_N) + NOISE_N) % NOISE_N) * NOISE_N + (((a % NOISE_N) + NOISE_N) % NOISE_N)] }
    var a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  function fbm(x, y) {
    return noise2(x / 22, y / 22) * 0.5 + noise2(x / 9, y / 9) * 0.3 + noise2(x / 3.5, y / 3.5) * 0.2
  }
  function hash(x, y) {
    var h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
    return h - Math.floor(h)
  }

  function spriteCanvas(sprite) {
    var tex = sprite.texture
    var src = tex && tex.baseTexture && tex.baseTexture.source
    var fr = tex && tex.frame
    if (!src || !fr || !fr.width || !fr.height) return null
    var trim = tex.trim
    var w = trim ? trim.width : fr.width
    var h = trim ? trim.height : fr.height
    var c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d').drawImage(src, fr.x, fr.y, fr.width, fr.height, trim ? trim.x : 0, trim ? trim.y : 0, fr.width, fr.height)
    return c
  }

  function greenToRed(d, i) {
    var r = d[i], g = d[i + 1], b = d[i + 2]
    if (!(g > r + 8 && g >= b)) return false
    var lum = g * 1.08
    d[i] = Math.min(255, lum)
    d[i + 1] = Math.min(255, r * 0.35 + lum * 0.06)
    d[i + 2] = Math.min(255, b * 0.35 + lum * 0.08)
    return true
  }

  function buildFeltCanvas(sprite) {
    var c = spriteCanvas(sprite)
    if (!c) return null
    var ctx = c.getContext('2d')
    var img = ctx.getImageData(0, 0, c.width, c.height)
    var d = img.data
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 8) greenToRed(d, i)
    ctx.putImageData(img, 0, 0)
    return c
  }

  function buildRailsCanvas(sprite) {
    var c = spriteCanvas(sprite)
    if (!c) return null
    var ctx = c.getContext('2d')
    var w = c.width, h = c.height
    var img = ctx.getImageData(0, 0, w, h)
    var d = img.data
    var N = w * h

    // 0 = transparent, 1 = felt, 2 = dark, 3 = other (wood / ring)
    var kind = new Uint8Array(N)
    for (var p = 0; p < N; p++) {
      var i = p * 4
      if (d[i + 3] < 8) continue
      var r = d[i], g = d[i + 1], b = d[i + 2]
      var mx = Math.max(r, g, b), sat = mx - Math.min(r, g, b)
      if (g > r + 8 && g >= b) kind[p] = 1
      else if (mx < 60 && sat < 30) kind[p] = 2
      else kind[p] = 3
    }

    // Pockets are the large dark blobs; thin dark grain lines stay part of the frame.
    var pockets = []
    var hole = new Uint8Array(N)
    var seen = new Uint8Array(N)
    var stack = new Int32Array(N)
    var minArea = Math.max(150, (w * h) / 4000)
    for (var s = 0; s < N; s++) {
      if (kind[s] !== 2 || seen[s]) continue
      var top = 0, area = 0, sx = 0, sy = 0
      var minX = w, maxX = 0, minY = h, maxY = 0
      var members = []
      stack[top++] = s
      seen[s] = 1
      while (top) {
        var q = stack[--top]
        var qx = q % w, qy = (q - qx) / w
        members.push(q)
        area++
        sx += qx
        sy += qy
        if (qx < minX) minX = qx
        if (qx > maxX) maxX = qx
        if (qy < minY) minY = qy
        if (qy > maxY) maxY = qy
        var nb = [qx > 0 ? q - 1 : -1, qx < w - 1 ? q + 1 : -1, qy > 0 ? q - w : -1, qy < h - 1 ? q + w : -1]
        for (var k = 0; k < 4; k++) {
          var nq = nb[k]
          if (nq >= 0 && !seen[nq] && kind[nq] === 2) {
            seen[nq] = 1
            stack[top++] = nq
          }
        }
      }
      var bw = maxX - minX + 1, bh = maxY - minY + 1
      var fill = area / (bw * bh)
      if (area < minArea || fill < 0.45 || bw > bh * 2.2 || bh > bw * 2.2) continue
      for (var m = 0; m < members.length; m++) hole[members[m]] = 1
      pockets.push({ cx: sx / area, cy: sy / area, r: Math.sqrt(area / Math.PI) })
    }

    // Soft felt mask so the snow lip fades into the cushion instead of forming hard lines.
    var feltBlur = new Float32Array(N)
    var tmp = new Float32Array(N)
    var R = 4
    for (var y0 = 0; y0 < h; y0++) {
      var acc = 0
      for (var x0 = -R; x0 < w + R; x0++) {
        var add = x0 + R < w && x0 + R >= 0 ? (kind[y0 * w + x0 + R] === 1 ? 1 : 0) : 0
        var sub = x0 - R - 1 >= 0 && x0 - R - 1 < w ? (kind[y0 * w + x0 - R - 1] === 1 ? 1 : 0) : 0
        acc += add - sub
        if (x0 >= 0 && x0 < w) tmp[y0 * w + x0] = acc / (2 * R + 1)
      }
    }
    for (var x1 = 0; x1 < w; x1++) {
      var acc2 = 0
      for (var y1 = -R; y1 < h + R; y1++) {
        var a2 = y1 + R < h && y1 + R >= 0 ? tmp[(y1 + R) * w + x1] : 0
        var s2 = y1 - R - 1 >= 0 && y1 - R - 1 < h ? tmp[(y1 - R - 1) * w + x1] : 0
        acc2 += a2 - s2
        if (y1 >= 0 && y1 < h) feltBlur[y1 * w + x1] = acc2 / (2 * R + 1)
      }
    }

    function nearestPocket(x, y) {
      for (var j = 0; j < pockets.length; j++) {
        var pk = pockets[j]
        var dd = Math.hypot(x - pk.cx, y - pk.cy)
        if (dd < pk.r * 1.6) return dd / pk.r
      }
      return -1
    }

    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var pi = y * w + x
        var i2 = pi * 4
        if (!kind[pi]) continue
        if (kind[pi] === 1) {
          greenToRed(d, i2)
          continue
        }
        var rr = d[i2], gg = d[i2 + 1], bb = d[i2 + 2]
        var v = Math.max(rr, gg, bb) / 255
        var sat2 = Math.max(rr, gg, bb) - Math.min(rr, gg, bb)
        if (hole[pi]) {
          d[i2] = 18
          d[i2 + 1] = 22
          d[i2 + 2] = 34
          continue
        }
        var near = nearestPocket(x, y)
        if (near > 0 && sat2 < 45 && v > 0.3) {
          // Pocket ring: polished gold.
          var t = Math.pow(v, 1.3)
          d[i2] = Math.min(255, 120 + 140 * t)
          d[i2 + 1] = Math.min(255, 80 + 130 * t)
          d[i2 + 2] = Math.min(255, 14 + 60 * t * t)
          continue
        }
        // Wooden frame: smooth packed snow. Ignore wood grain so no streaks survive.
        var n = fbm(x, y)
        var lip = feltBlur[pi]
        var base = 226 + 26 * n - 40 * lip
        var sparkle = hash(x + 7, y + 3) > 0.988 ? 22 : 0
        d[i2] = Math.min(255, base - 5 + sparkle)
        d[i2 + 1] = Math.min(255, base + sparkle)
        d[i2 + 2] = Math.min(255, base + 12 + sparkle)
      }
    }
    ctx.putImageData(img, 0, 0)

    var flakeScale = 1
    var game = sprite.game
    if (game && game.canvas && sprite.worldScale) {
      var css = game.canvas.getBoundingClientRect().width / game.width
      var ws = Math.abs(sprite.worldScale.x) * css
      if (ws > 0.01) flakeScale = 1 / ws
    }
    pockets.forEach(function (pk, idx) { drawSnowPile(ctx, pk, idx, flakeScale) })
    return c
  }

  function drawSnowPile(ctx, pk, idx, flakeScale) {
    var r = pk.r
    var seed = idx * 31.7
    ctx.save()
    ctx.beginPath()
    ctx.arc(pk.cx, pk.cy, r * 0.97, 0, Math.PI * 2)
    ctx.clip()

    // Irregular mound settled against the bottom of the pocket.
    var steps = 28
    ctx.beginPath()
    ctx.moveTo(pk.cx - r, pk.cy + r)
    for (var s = 0; s <= steps; s++) {
      var t = s / steps
      var dx = (t * 2 - 1)
      var dome = Math.sqrt(Math.max(0, 1 - dx * dx))
      var bump = noise2(seed + t * 5, seed) * 0.5 + noise2(seed + t * 13, seed + 4) * 0.25
      var height = r * (0.35 + 0.55 * bump) * dome + r * 0.08
      ctx.lineTo(pk.cx + dx * r, pk.cy + r - height - r * 0.15)
    }
    ctx.lineTo(pk.cx + r, pk.cy + r)
    ctx.closePath()
    var grad = ctx.createLinearGradient(0, pk.cy - r * 0.2, 0, pk.cy + r)
    grad.addColorStop(0, 'rgba(250,252,255,0.97)')
    grad.addColorStop(1, 'rgba(190,204,226,0.95)')
    ctx.fillStyle = grad
    ctx.fill()

    // Loose flakes, same look as the falling snow, resting on and around the pile.
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    var count = Math.round(16 + r * 0.35)
    for (var f = 0; f < count; f++) {
      var a = hash(seed + f, 1.3) * Math.PI * 2
      var dist = Math.sqrt(hash(seed + f, 7.1)) * r * 0.9
      var fx = pk.cx + Math.cos(a) * dist
      var fy = pk.cy + Math.sin(a) * dist * 0.9 + r * 0.1
      var fr = (1 + hash(seed + f, 3.7) * 2) * flakeScale
      ctx.beginPath()
      ctx.arc(fx, fy, fr, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function skinSprite(game, sprite, key, builder) {
    if (!sprite || !sprite.texture) return
    if (sprite.key === key) return
    if (!game.cache.checkImageKey(key)) {
      var canvas = builder(sprite)
      if (!canvas) return
      game.cache.addImage(key, null, canvas)
    }
    var rec = scene.skins.filter(function (s) { return s.sprite === sprite })[0]
    if (!rec) scene.skins.push(rec = { sprite: sprite })
    rec.key = sprite.key
    rec.frame = sprite.frameName
    var sx = sprite.scale.x, sy = sprite.scale.y
    sprite.loadTexture(key)
    sprite.scale.set(sx, sy)
  }

  function restoreSkins() {
    scene.skins.forEach(function (rec) {
      var s = rec.sprite
      if (s && s.key && String(s.key).indexOf('xmas_') === 0 && rec.key) {
        var sx = s.scale.x, sy = s.scale.y
        s.loadTexture(rec.key, rec.frame)
        s.scale.set(sx, sy)
      }
    })
    scene.skins = []
  }

  function prepareSceneTextures(game) {
    if (scene.bgReady || scene.bgLoading) return
    scene.bgLoading = true
    loadImage('/assets/xmas/xmas_bg.png').then(function (img) {
      game.cache.addImage('xmas_bg', null, img)
      scene.bgReady = true
    }).catch(function () { scene.bgLoading = false })
  }

  function giftColorFor(ballID, EE) {
    if (ballID === 8) return 'black'
    var mine = EE.playersParams && EE.playersParams[0] && EE.playersParams[0].ballsType
    var solid = ballID >= 1 && ballID <= 7
    var mineIsSolid = mine !== 2
    return solid === mineIsSolid ? 'blue' : 'red'
  }

  function applyScene(game, EE, sg) {
    var bg = sg.backgroundLevel
    if (bg && scene.bgReady && bg.key !== 'xmas_bg') {
      if (!scene.bgOrig) scene.bgOrig = { key: bg.key, frame: bg.frameName, w: bg.width, h: bg.height }
      bg.loadTexture('xmas_bg')
      bg.width = scene.bgOrig.w
      bg.height = scene.bgOrig.h
    }

    skinSprite(game, sg.table, 'xmas_table_base', buildRailsCanvas)
    skinSprite(game, sg.topTable, 'xmas_table_top', buildRailsCanvas)

    var top = sg.topTable
    if (top && top.parent) {
      if (!scene.tableFx || scene.tableFx.parent !== top.parent) {
        if (!game.cache.checkImageKey('xmas_tablefx')) {
          game.cache.addImage('xmas_tablefx', null, buildTableFx(top.texture.frame.width, top.texture.frame.height))
        }
        scene.tableFx = game.add.sprite(top.x, top.y, 'xmas_tablefx')
        top.parent.addChildAt(scene.tableFx, top.parent.getChildIndex(top) + 1)
      }
      scene.tableFx.x = top.x
      scene.tableFx.y = top.y
      scene.tableFx.scale.set(top.scale.x, top.scale.y)
      scene.tableFx.anchor.set(top.anchor.x, top.anchor.y)
      scene.tableFx.visible = true
    }

    var balls = (sg.container_Balls && sg.container_Balls.children) || []
    balls.forEach(function (b) {
      var im = b.ballImg
      if (!im || typeof b.ballID !== 'number' || b.ballID === 0) return
      var color = giftColorFor(b.ballID, EE)
      var key = giftKey(game, color, b.ballID)
      var gift = b.__xmasGift
      if (!gift || gift.parent !== im.parent) {
        gift = b.__xmasGift = game.add.sprite(0, 0, key)
        gift.anchor.set(0.5, 0.52)
        im.parent.addChild(gift)
        scene.gifts.push(b)
        b.__lastX = b.x
        b.__lastY = b.y
      }
      if (gift.key !== key) gift.loadTexture(key)
      gift.width = gift.height = 46
      gift.visible = true
      var moved = (b.x - b.__lastX) + (b.y - b.__lastY)
      gift.rotation += moved * 0.045
      if (Math.abs(moved) < 0.01) gift.rotation *= 0.92
      b.__lastX = b.x
      b.__lastY = b.y
      im.alpha = 0
      if (b.shade) {
        if (b.__shadeAlpha == null) b.__shadeAlpha = b.shade.alpha
        b.shade.alpha = 0
      }
    })
  }

  function clearScene() {
    var sg = window.__PLP && window.__PLP.ER && window.__PLP.ER.screenGame
    if (sg && sg.backgroundLevel && scene.bgOrig && sg.backgroundLevel.key === 'xmas_bg') {
      sg.backgroundLevel.loadTexture(scene.bgOrig.key, scene.bgOrig.frame)
    }
    scene.bgOrig = null
    restoreSkins()
    if (scene.tableFx) scene.tableFx.visible = false
    scene.gifts.forEach(function (b) {
      if (b.__xmasGift) b.__xmasGift.visible = false
      if (b.ballImg) b.ballImg.alpha = 1
      if (b.shade && b.__shadeAlpha != null) b.shade.alpha = b.__shadeAlpha
    })
  }

  function updateGameScene(plp) {
    if (!plp || !plp.game || !plp.ER || !plp.EE) return
    var game = plp.game
    var sg = plp.ER.screenGame
    var inGame = game.state.current === 'StateGame' && sg && sg.screenGroup && sg.screenGroup.worldVisible
    var xmas = inGame && isXmasLevel(plp.EE.currentLevel)
    if (xmas) {
      prepareSceneTextures(game)
      applyScene(game, plp.EE, sg)
      scene.active = true
    } else if (scene.active) {
      clearScene()
      scene.active = false
    }
    drawSnow(game, xmas)
  }

  function tick() {
    var plp = window.__PLP
    if (!state.hooked) state.hooked = hookConfig()
    if (plp && plp.game && plp.game.cache) prepareTextures(plp.game)
    var ls = plp && plp.ER && plp.ER.screenLevelSelection
    if (ls && plp.EE) {
      if ((state.frame = (state.frame || 0) + 1) % 15 === 0) skinCard(plp.game)
      updatePlayButton(ls, plp.EE)
    }
    try {
      updateGameScene(plp)
    } catch (e) {
      if (!state.sceneErr) console.warn('xmas scene error:', e && e.message)
      state.sceneErr = true
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})()
