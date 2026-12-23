(function () {
  'use strict'

  function perfNow() {
    return window.performance && performance.now ? performance.now() : Date.now()
  }

  /* ------------------------------------------------------------------ *
   * Main loading: smooth 0% -> 100% ramp, never shows NaN/undefined
   * ------------------------------------------------------------------ */
  var MIN_LOAD_MS = 1450
  var load = { t0: 0, target: 0, shown: 0, done: false, finished: false }

  function safePct(value) {
    var n = Number(value)
    if (!isFinite(n)) return 0
    return Math.max(0, Math.min(100, n))
  }

  function paintLoad(state, value) {
    var shown = Math.max(0, Math.min(100, Math.round(value)))
    try {
      if (state && state.Text) {
        var label = shown + '%'
        if (state.Text.text !== label) state.Text.text = label
      }
      if (state && state.Logo && state.LogoActive && state.Logo.texture && state.Logo.texture.crop) {
        state.Logo.texture.crop.height = state.LogoActive.height - (state.LogoActive.height * shown) / 100
      }
    } catch (error) {}
  }

  window.__PLP_LOADSTEP = function (state, pct) {
    if (!load.t0) load.t0 = perfNow()
    pct = safePct(pct)
    if (pct > load.target) load.target = pct
    paintLoad(state, load.shown)
  }

  window.__PLP_LOADDONE = function () {
    if (!load.t0) load.t0 = perfNow()
    load.done = true
  }

  window.__PLP_LOADING = function (state) {
    var t = perfNow()
    if (!load.t0) load.t0 = t
    var elapsed = t - load.t0
    var ramp = Math.min(100, (elapsed / MIN_LOAD_MS) * 100)
    var target = Math.max(load.target, ramp)
    if (!load.done) target = Math.min(99, target)
    load.shown += (target - load.shown) * 0.2
    if (target - load.shown < 0.35) load.shown = target
    paintLoad(state, load.shown)
    if (load.done && load.shown >= 99.5 && !load.finished) {
      load.finished = true
      paintLoad(state, 100)
      setTimeout(function () {
        try {
          if (window.__PLP && window.__PLP.game) window.__PLP.game.state.start('StateGame')
        } catch (error) {}
      }, 120)
    }
  }

  /* ------------------------------------------------------------------ *
   * Table Prints ("manteles") catalog used by the Store prints tab
   * ------------------------------------------------------------------ */
  var PRINT_FALLBACK = [
    'print_celtic', 'print_christmas', 'print_dracula', 'print_eagle', 'print_easterBunny', 'print_fastCar',
    'print_flagARG', 'print_flagAUS', 'print_flagBEL', 'print_flagBIH', 'print_flagBRA', 'print_flagCHE',
    'print_flagCHL', 'print_flagCOL', 'print_flagCRI', 'print_flagDEU', 'print_flagDZA', 'print_flagECU',
    'print_flagENG', 'print_flagESP', 'print_flagFRA', 'print_flagGRC', 'print_flagHRV', 'print_flagITA',
    'print_flagMEX', 'print_flagNLD', 'print_flagPRT', 'print_flagURY', 'print_flagUSA', 'print_frankenstein',
    'print_inca', 'print_lion', 'print_mosconi', 'print_pirate', 'print_pltRocks', 'print_pool', 'print_poolShark',
    'print_ramadan', 'print_sixShooter', 'print_stNicholas', 'print_striker', 'print_wolf', 'print_world', 'print_yuXin',
  ]
  var printsCatalog = null

  function printTitle(name) {
    if (name === 'print_pool') return "EMIL OWELL'S"
    var label = String(name).replace(/^print_/, '')
    if (/^flag/i.test(label)) label = label.replace(/^flag/, '')
    label = label.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim()
    return (label || String(name)).toUpperCase()
  }

  window.__PLP_PRINTS = function (EE, ER) {
    if (printsCatalog) return printsCatalog
    var names = PRINT_FALLBACK
    try {
      if (ER && ER.screenGame && ER.screenGame.printsNames && ER.screenGame.printsNames.length) {
        names = ER.screenGame.printsNames
      }
    } catch (error) {}
    printsCatalog = names.map(function (name) {
      return {
        productID: name,
        printName: name,
        title: printTitle(name),
        CFGProfile: { aim: 8, power: 8, spin: 8 },
        CFGDeals: [
          { dealID: 'default', currency: 'GCASH', index: 1, value: 0, enabled: false },
          { dealID: 'recharge', currency: 'GCASH', index: 2, value: 0, enabled: false },
          { dealID: 'sell', currency: 'GCASH', index: 3, value: 0, enabled: false },
        ],
      }
    })
    return printsCatalog
  }

  /* ------------------------------------------------------------------ *
   * VIP badge (gold 3D) + pulsing red "King" name
   * ------------------------------------------------------------------ */
  var VIP_KEY = 'plp_vip_badge'
  var VIP_GLOW_KEY = 'plp_vip_badge_glow'
  var PROFILE_FRAME_KEY = 'plp_profile_gold_frame'
  var PULSE_PERIOD_MS = 1100

  function badgeShape(ctx, w, h, cut) {
    ctx.beginPath()
    ctx.moveTo(cut, 0)
    ctx.lineTo(w - cut, 0)
    ctx.lineTo(w, cut)
    ctx.lineTo(w, h - cut)
    ctx.lineTo(w - cut, h)
    ctx.lineTo(cut, h)
    ctx.lineTo(0, h - cut)
    ctx.lineTo(0, cut)
    ctx.closePath()
  }

  function buildVipCanvas() {
    var W = 320
    var H = 160
    var canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    var ctx = canvas.getContext('2d')
    var faceTop = 14
    var faceH = H - 28
    var cut = 30

    // Polished gold reads as metal because of hard-edged reflection bands
    // (bright sky above a dark horizon line), not because of a smooth ramp.
    function polishedGold(y0, y1) {
      var g = ctx.createLinearGradient(0, y0, 0, y1)
      g.addColorStop(0.0, '#fff8d6')
      g.addColorStop(0.12, '#ffe58a')
      g.addColorStop(0.3, '#f7c531')
      g.addColorStop(0.46, '#c98a06')
      g.addColorStop(0.5, '#7a4a00')
      g.addColorStop(0.54, '#a86c02')
      g.addColorStop(0.7, '#e9ad1c')
      g.addColorStop(0.86, '#ffd75a')
      g.addColorStop(1.0, '#9c6300')
      return g
    }

    // extruded body (3D depth) — deep warm gold, not brown
    var depth = 14
    ctx.save()
    ctx.translate(0, depth)
    badgeShape(ctx, W, faceH, cut)
    var bodyGrad = ctx.createLinearGradient(0, 0, 0, faceH)
    bodyGrad.addColorStop(0, '#b67a06')
    bodyGrad.addColorStop(0.6, '#7d4c00')
    bodyGrad.addColorStop(1, '#4a2b00')
    ctx.fillStyle = bodyGrad
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.translate(0, faceTop)

    // face — mirror-polished gold
    badgeShape(ctx, W, faceH, cut)
    ctx.fillStyle = polishedGold(0, faceH)
    ctx.fill()

    ctx.save()
    badgeShape(ctx, W, faceH, cut)
    ctx.clip()
    // warm-to-cool horizontal tint so the plate catches light from the left
    var side = ctx.createLinearGradient(0, 0, W, 0)
    side.addColorStop(0, 'rgba(255,250,220,0.28)')
    side.addColorStop(0.45, 'rgba(255,240,180,0)')
    side.addColorStop(1, 'rgba(90,50,0,0.22)')
    ctx.fillStyle = side
    ctx.fillRect(0, 0, W, faceH)
    // diagonal specular streaks
    ctx.globalCompositeOperation = 'lighter'
    var streaks = [[0.18, 26, 0.55], [0.3, 9, 0.4], [0.72, 16, 0.3]]
    for (var s = 0; s < streaks.length; s++) {
      var sx = W * streaks[s][0]
      var sw = streaks[s][1]
      var sg = ctx.createLinearGradient(sx - sw, 0, sx + sw, 0)
      sg.addColorStop(0, 'rgba(255,240,180,0)')
      sg.addColorStop(0.5, 'rgba(255,246,210,' + streaks[s][2] + ')')
      sg.addColorStop(1, 'rgba(255,240,180,0)')
      ctx.fillStyle = sg
      ctx.beginPath()
      ctx.moveTo(sx - sw + 40, 0)
      ctx.lineTo(sx + sw + 40, 0)
      ctx.lineTo(sx + sw - 40, faceH)
      ctx.lineTo(sx - sw - 40, faceH)
      ctx.closePath()
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    // very fine brushed micro-texture
    for (var g1 = 0; g1 < faceH; g1 += 2) {
      var n = Math.sin(g1 * 12.9898) * 43758.5453
      n = n - Math.floor(n)
      ctx.fillStyle = n > 0.5
        ? 'rgba(255,250,225,' + (0.03 + 0.05 * n).toFixed(3) + ')'
        : 'rgba(90,50,0,' + (0.03 + 0.05 * n).toFixed(3) + ')'
      ctx.fillRect(0, g1, W, 1)
    }
    ctx.restore()

    // beveled frame: bright top-left edge, dark bottom-right edge
    ctx.lineJoin = 'miter'
    ctx.save()
    ctx.translate(9, 9)
    badgeShape(ctx, W - 18, faceH - 18, cut - 8)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(90,52,0,0.65)'
    ctx.stroke()
    ctx.restore()
    ctx.save()
    ctx.translate(11, 11)
    badgeShape(ctx, W - 18, faceH - 18, cut - 8)
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,246,200,0.75)'
    ctx.stroke()
    ctx.restore()

    // outer rim — dark edge + polished gold band + hairline highlight
    badgeShape(ctx, W, faceH, cut)
    ctx.lineWidth = 10
    ctx.strokeStyle = '#3d2300'
    ctx.stroke()
    ctx.lineWidth = 6
    ctx.strokeStyle = polishedGold(0, faceH)
    ctx.stroke()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(255,250,220,0.9)'
    ctx.save()
    ctx.translate(1.5, 1.5)
    badgeShape(ctx, W - 3, faceH - 3, cut - 1)
    ctx.stroke()
    ctx.restore()

    // VIP letters — embossed polished gold
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 92px Tahoma, "Arial Black", Arial, sans-serif'
    var tx = W / 2
    var ty = faceH / 2 + 4
    ctx.lineJoin = 'round'
    var extrude = ctx.createLinearGradient(0, ty - 40, 0, ty + 50)
    extrude.addColorStop(0, '#8a5300')
    extrude.addColorStop(1, '#3d2300')
    ctx.fillStyle = extrude
    for (var d = 7; d >= 1; d--) ctx.fillText('VIP', tx, ty + d)
    ctx.lineWidth = 12
    ctx.strokeStyle = '#2e1a00'
    ctx.strokeText('VIP', tx, ty)
    ctx.lineWidth = 5
    ctx.strokeStyle = polishedGold(ty - 50, ty + 50)
    ctx.strokeText('VIP', tx, ty)
    ctx.fillStyle = polishedGold(ty - 40, ty + 40)
    ctx.fillText('VIP', tx, ty)
    // crisp top highlight on the letters
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W, ty - 4)
    ctx.clip()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,252,230,0.85)'
    ctx.strokeText('VIP', tx, ty - 1)
    ctx.restore()

    // star glints on the corners and a letter
    function glint(x, y, r) {
      var rg = ctx.createRadialGradient(x, y, 0, x, y, r)
      rg.addColorStop(0, 'rgba(255,255,255,1)')
      rg.addColorStop(0.25, 'rgba(255,248,210,0.8)')
      rg.addColorStop(1, 'rgba(255,240,180,0)')
      ctx.fillStyle = rg
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.beginPath()
      ctx.moveTo(x - r * 1.6, y)
      ctx.lineTo(x, y - r * 0.12)
      ctx.lineTo(x + r * 1.6, y)
      ctx.lineTo(x, y + r * 0.12)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x, y - r * 1.6)
      ctx.lineTo(x + r * 0.12, y)
      ctx.lineTo(x, y + r * 1.6)
      ctx.lineTo(x - r * 0.12, y)
      ctx.closePath()
      ctx.fill()
    }
    glint(cut + 4, 8, 9)
    glint(tx - 62, ty - 30, 7)
    glint(W - 22, faceH - 30, 5)

    ctx.restore()
    return canvas
  }

  function buildVipGlowCanvas(badgeCanvas) {
    var W = 440
    var H = 280
    var canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    var ctx = canvas.getContext('2d')
    var dx = (W - badgeCanvas.width) / 2
    var dy = (H - badgeCanvas.height) / 2
    ctx.save()
    ctx.shadowColor = '#ffc928'
    ctx.shadowBlur = 20
    ctx.drawImage(badgeCanvas, dx, dy)
    ctx.restore()
    ctx.save()
    ctx.shadowColor = '#f0a800'
    ctx.shadowBlur = 12
    ctx.drawImage(badgeCanvas, dx, dy)
    ctx.restore()
    // keep only the halo so the glow never repaints the badge over itself
    ctx.globalCompositeOperation = 'destination-out'
    ctx.drawImage(badgeCanvas, dx, dy)
    ctx.globalCompositeOperation = 'source-over'
    return canvas
  }

  function visibleInTree(node, world) {
    if (node.renderable === false) return false
    var cur = node
    while (cur && cur !== world) {
      if (cur.visible === false || cur.exists === false) return false
      if (typeof cur.alpha === 'number' && cur.alpha <= 0.02) return false
      cur = cur.parent
    }
    return true
  }

  function collectTexts(node, out, world, depth) {
    if (!node || depth > 8) return
    if (typeof node.text === 'string' && node.style && node.context) out.push(node)
    if (node.children && node.children.length) {
      for (var i = 0; i < node.children.length; i++) {
        var child = node.children[i]
        if (child && child !== world) collectTexts(child, out, world, depth + 1)
      }
    }
  }

  function lerp(a, b, k) {
    return Math.round(a + (b - a) * k)
  }

  var COPYRIGHT_TEXT = '2027 - Copyright Max Pro'

  function applyCopyright() {
    try {
      var plp = window.__PLP
      var ER = plp && plp.ER
      if (!ER) return
      var screens = ['screenLevelSelection', 'screenGame', 'screenSearching', 'screenStore', 'screenSettings', 'screenForeground']
      for (var i = 0; i < screens.length; i++) {
        var scr = ER[screens[i]]
        var txt = scr && scr.Copytright
        if (txt && typeof txt.text === 'string' && txt.text !== COPYRIGHT_TEXT) {
          txt.setText(COPYRIGHT_TEXT)
        }
      }
    } catch (error) {}
  }

  function avatarChild(container) {
    if (!container || !container.children) return null
    for (var i = 0; i < container.children.length; i++) {
      var ch = container.children[i]
      if (ch && ch.exists !== false && ch.width > 40 && ch.height > 40 && ch.key && typeof ch.key === 'string' && ch.key !== 'pak_game') {
        return ch
      }
    }
    for (var j = 0; j < container.children.length; j++) {
      var c2 = container.children[j]
      if (c2 && c2.exists !== false && c2.width > 40 && c2.height > 40) return c2
    }
    return null
  }

  var AVATAR_WORLD_SIZE = 92

  function fitAvatar(pic, container) {
    var tex = pic.texture && pic.texture.frame
    if (!tex || !tex.width || !tex.height) return
    var ws = (container.worldScale && container.worldScale.x) || 1
    var target = AVATAR_WORLD_SIZE / ws
    var s = target / Math.max(tex.width, tex.height)
    if (!isFinite(s) || s <= 0) return
    if (Math.abs(pic.scale.x - s) > 0.0005 || Math.abs(pic.scale.y - s) > 0.0005) pic.scale.set(s, s)
  }

  function equalizePlayerProfile(plp) {
    try {
      var game = plp.game
      var sg = plp.ER && plp.ER.screenGame
      if (!game || !sg || !sg.screenGroup || !sg.screenGroup.visible) return
      var c1 = sg.container_PicP1
      var c2 = sg.container_PicP2
      if (!c1 || !c2 || !c1.visible || !c2.visible) return
      var p1 = sg.picP1 || avatarChild(c1)
      var p2 = sg.picP2 || avatarChild(c2)
      if (!p1 || !p2 || !p2.scale || !p1.scale) return
      // Avatars use textures of different resolutions (115px vs 1024px), so
      // they must be matched by displayed size, never by copying scale.
      fitAvatar(p1, c1)
      fitAvatar(p2, c2)
      var p2wp = p2.worldPosition
      var c1wp = c1.worldPosition
      var c1ws = c1.worldScale
      if (p2wp && c1wp && c1ws && c1ws.x) {
        var worldW = game.width || 1200
        var targetWorldX = worldW - p2wp.x
        var targetLocalX = (targetWorldX - c1wp.x) / c1ws.x
        if (isFinite(targetLocalX) && Math.abs(p1.x - targetLocalX) > 0.4) {
          p1.x = targetLocalX
        }
      }
    } catch (error) {}
  }

  function fitMenuProfileAvatar(plp) {
    try {
      var screen = plp.ER && plp.ER.screenLevelSelection
      var picture = screen && screen.picture
      var mask = picture && picture._mask
      var frame = picture && picture.texture && picture.texture.frame
      var shape = mask && mask.graphicsData && mask.graphicsData[0] && mask.graphicsData[0].shape
      if (!mask || !mask.scale || !frame || !shape || !shape.width || !shape.height) return

      var scaleX = frame.width / shape.width
      var scaleY = frame.height / shape.height
      if (!isFinite(scaleX) || !isFinite(scaleY) || scaleX <= 0 || scaleY <= 0) return
      if (Math.abs(mask.scale.x - scaleX) > 0.001 || Math.abs(mask.scale.y - scaleY) > 0.001) {
        mask.scale.set(scaleX, scaleY)
      }
    } catch (error) {}
  }

  function buildProfileFrameCanvas() {
    var canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 480
    var ctx = canvas.getContext('2d')
    var gold = ctx.createLinearGradient(0, 22, 0, 458)
    gold.addColorStop(0, '#fff4b8')
    gold.addColorStop(0.12, '#e7b53a')
    gold.addColorStop(0.27, '#9b630d')
    gold.addColorStop(0.43, '#ffe58a')
    gold.addColorStop(0.58, '#b87812')
    gold.addColorStop(0.76, '#f2ca55')
    gold.addColorStop(0.9, '#8d5709')
    gold.addColorStop(1, '#ffe9a0')

    function drawOutline() {
      ctx.beginPath()
      ctx.moveTo(48, 42)
      ctx.lineTo(84, 32)
      ctx.bezierCurveTo(184, 26, 341, 29, 448, 36)
      ctx.quadraticCurveTo(469, 39, 468, 61)
      ctx.lineTo(468, 171)
      ctx.lineTo(477, 188)
      ctx.lineTo(469, 422)
      ctx.quadraticCurveTo(468, 446, 445, 444)
      ctx.lineTo(268, 440)
      ctx.lineTo(76, 449)
      ctx.quadraticCurveTo(51, 450, 49, 427)
      ctx.lineTo(43, 173)
      ctx.lineTo(34, 149)
      ctx.lineTo(43, 127)
      ctx.lineTo(38, 66)
      ctx.quadraticCurveTo(38, 47, 48, 42)
      ctx.closePath()
    }

    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.save()
    ctx.shadowColor = 'rgba(35, 18, 0, 0.78)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 4
    drawOutline()
    ctx.lineWidth = 27
    ctx.strokeStyle = '#503000'
    ctx.stroke()
    ctx.restore()

    drawOutline()
    ctx.lineWidth = 20
    ctx.strokeStyle = '#76500d'
    ctx.stroke()
    drawOutline()
    ctx.lineWidth = 13
    ctx.strokeStyle = gold
    ctx.stroke()
    drawOutline()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255, 249, 215, 0.86)'
    ctx.stroke()
    drawOutline()
    ctx.setLineDash([2, 11])
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(255, 255, 235, 0.62)'
    ctx.stroke()
    ctx.setLineDash([])

    return canvas
  }

  function ensureMenuProfileFrame(plp) {
    try {
      var game = plp.game
      var screen = plp.ER && plp.ER.screenLevelSelection
      var picture = screen && screen.picture
      var parent = picture && picture.parent
      if (!game || !game.cache || !screen || !picture || !parent || picture.exists === false) return

      if (!game.cache.checkImageKey(PROFILE_FRAME_KEY)) {
        game.cache.addImage(PROFILE_FRAME_KEY, '', buildProfileFrameCanvas())
      }

      var frame = screen.__plpGoldProfileFrame
      if (frame && (frame.exists === false || frame.__plpTargetPicture !== picture)) {
        if (frame.destroy) frame.destroy()
        frame = null
        screen.__plpGoldProfileFrame = null
      }
      if (!frame) {
        frame = game.add.image(0, 0, PROFILE_FRAME_KEY)
        frame.anchor.set(0.5, 0.5)
        frame.inputEnabled = false
        frame.__plpTargetPicture = picture
        if (typeof parent.add === 'function') parent.add(frame)
        else if (typeof parent.addChild === 'function') parent.addChild(frame)
        else {
          frame.destroy()
          return
        }
        screen.__plpGoldProfileFrame = frame
      }

      frame.x = picture.x
      frame.y = picture.y
      frame.width = picture.width + 16
      frame.height = picture.height + 4
      frame.visible = picture.visible !== false
    } catch (error) {}
  }

  function startDecorations(plp) {
    var game = plp.game
    if (!game) return
    var badgeCanvas = null
    var glowCanvas = null

    function ensureBadgeTexture() {
      try {
        if (!game.cache) return false
        if (!game.cache.checkImageKey(VIP_KEY)) {
          badgeCanvas = buildVipCanvas()
          game.cache.addImage(VIP_KEY, '', badgeCanvas)
          glowCanvas = buildVipGlowCanvas(badgeCanvas)
          game.cache.addImage(VIP_GLOW_KEY, '', glowCanvas)
        } else if (!game.cache.checkImageKey(VIP_GLOW_KEY)) {
          badgeCanvas = buildVipCanvas()
          game.cache.addImage(VIP_KEY, '', badgeCanvas)
          glowCanvas = buildVipGlowCanvas(badgeCanvas)
          game.cache.addImage(VIP_GLOW_KEY, '', glowCanvas)
        }
        return true
      } catch (error) {
        return false
      }
    }

    var trackedBadges = []

    function dropBadgeItem(item) {
      try {
        if (item.badge && item.badge.destroy) item.badge.destroy()
      } catch (error) {}
      try {
        if (item.glow && item.glow.destroy) item.glow.destroy()
      } catch (error) {}
    }

    function tick() {
      requestAnimationFrame(tick)
      try {
        applyCopyright()
        equalizePlayerProfile(plp)
        fitMenuProfileAvatar(plp)
        ensureMenuProfileFrame(plp)
      } catch (error) {}
      try {
        if (!game.world || !ensureBadgeTexture()) return
        var texts = []
        collectTexts(game.world, texts, game.world, 0)
        if (!texts.length) return
        var t = perfNow()
        // drop badges whose text left the display tree (screen changed / text destroyed)
        for (var ti = 0; ti < texts.length; ti++) texts[ti].__plpTick = t
        for (var bi = trackedBadges.length - 1; bi >= 0; bi--) {
          var item = trackedBadges[bi]
          if (!item.txt || item.txt.exists === false || item.txt.__plpTick !== t) {
            dropBadgeItem(item)
            trackedBadges.splice(bi, 1)
          }
        }
        var k = 0.5 + 0.5 * Math.sin((t / PULSE_PERIOD_MS) * Math.PI * 2)
        var r = lerp(255, 255, k)
        var g = lerp(28, 120, k)
        var b = lerp(24, 84, k)
        var fill = 'rgb(' + r + ',' + g + ',' + b + ')'
        var glow = 'rgba(255,' + lerp(40, 150, k) + ',30,' + (0.55 + 0.35 * k).toFixed(2) + ')'
        for (var i = 0; i < texts.length; i++) {
          var txt = texts[i]
          var raw = String(txt.text).trim()
          if (raw !== 'King') {
            if (txt.__plpBadge) txt.__plpBadge.visible = false
            continue
          }
          if (!txt.__plpStyled) {
            txt.__plpStyled = true
            txt.style.stroke = '#3d0000'
            txt.style.strokeThickness = Math.max(3, Number(txt.style.strokeThickness) || 0)
            txt.style.shadowOffsetX = 0
            txt.style.shadowOffsetY = 0
            txt.style.shadowBlur = 9
            txt.style.shadowStroke = false
            txt.style.shadowFill = true
            txt.style.fontStyle = 'bold'
          }
          if (txt.style.fill !== fill || txt.style.shadowColor !== glow) {
            txt.style.fill = fill
            txt.style.shadowColor = glow
            txt.dirty = true
          }
          // ---- small golden VIP badge next to the name ----
          var bounds
          try {
            bounds = txt.getBounds()
          } catch (error) {
            bounds = null
          }
          if (!bounds || !isFinite(bounds.x) || bounds.width <= 0) {
            if (txt.__plpBadge) txt.__plpBadge.visible = false
            continue
          }
          var badge = txt.__plpBadge
          if (badge && (badge.exists === false || badge.key !== VIP_KEY)) {
            try {
              if (badge.destroy) badge.destroy()
            } catch (error) {}
            if (txt.__plpGlow) {
              try {
                if (txt.__plpGlow.destroy) txt.__plpGlow.destroy()
              } catch (error) {}
            }
            txt.__plpBadge = null
            txt.__plpGlow = null
            badge = null
          }
          if (!badge) {
            badge = game.add.image(0, 0, VIP_KEY)
            badge.__baseH = 160
            badge.anchor.set(0, 0.5)
            badge.visible = false
            badge.__plpBadge = true
            txt.__plpBadge = badge
            var glow = null
            try {
              if (game.cache.checkImageKey(VIP_GLOW_KEY) && txt.__plpGlow !== false) {
                glow = game.add.image(0, 0, VIP_GLOW_KEY)
                glow.anchor.set(0.5)
                glow.visible = false
                badge.__plpGlow = glow
                txt.__plpGlow = glow
              } else {
                txt.__plpGlow = false
              }
            } catch (error) {
              txt.__plpGlow = false
            }
            trackedBadges.push({ txt: txt, badge: badge, glow: glow })
          }
          var show = visibleInTree(txt, game.world)
          badge.visible = show
          var glowImg = badge.__plpGlow
          if (glowImg) glowImg.visible = show
          if (show) {
            var spark = 0.5 + 0.5 * Math.sin((t / 420) * Math.PI * 2)
            var targetH = Math.max(22, Math.min(48, bounds.height * 1.4))
            var scale = (targetH / badge.__baseH) * (1 + 0.02 * spark)
            badge.scale.set(scale)
            var bx = bounds.x + bounds.width + targetH * 0.34
            var by = bounds.y + bounds.height * 0.46
            badge.x = bx
            badge.y = by
            badge.angle = -7
            if (glowImg) {
              var glowH = targetH * (280 / 160) * 1.04
              glowImg.scale.set(glowH / 280)
              glowImg.x = bx + targetH * 0.97
              glowImg.y = by
              glowImg.alpha = 0.22 + 0.2 * spark
            }
          }
        }
      } catch (error) {}
    }

    requestAnimationFrame(tick)
  }

  /* ------------------------------------------------------------------ *
   * Device / orientation helpers (iPhone, Android, tablets, desktop)
   * ------------------------------------------------------------------ */
  var resetTimer = null

  function isTouchDevice() {
    return (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      (window.matchMedia && matchMedia('(pointer: coarse)').matches)
    )
  }

  function updateOrientation() {
    var overlay = document.getElementById('wrongRotation')
    if (!overlay) return
    var portrait = window.innerHeight > window.innerWidth
    var show = isTouchDevice() && portrait
    overlay.classList.toggle('plp-rot-on', show)
  }

  function refreshLayout() {
    clearTimeout(resetTimer)
    resetTimer = setTimeout(function () {
      try {
        updateOrientation()
        var plp = window.__PLP
        if (plp && plp.game && plp.game.scale && typeof plp.game.scale.refresh === 'function') {
          plp.game.scale.refresh()
        }
      } catch (error) {}
    }, 140)
  }

  function hookViewport() {
    updateOrientation()
    window.addEventListener('resize', refreshLayout, false)
    window.addEventListener('orientationchange', function () {
      setTimeout(refreshLayout, 240)
      setTimeout(refreshLayout, 700)
    }, false)
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener('resize', refreshLayout)
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hookViewport)
  } else {
    hookViewport()
  }

  /* ------------------------------------------------------------------ *
   * Wait for the game bridge (window.__PLP) and attach decorations
   * ------------------------------------------------------------------ */
  var attachTimer = setInterval(function () {
    var plp = window.__PLP
    if (plp && plp.game) {
      clearInterval(attachTimer)
      startDecorations(plp)
    }
  }, 250)
})()
