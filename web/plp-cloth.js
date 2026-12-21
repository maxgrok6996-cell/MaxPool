(function () {
  'use strict'

  var PRINT_ID = 'print_pool'
  var FALLBACK_INDEX = 35
  var applied = false

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  function drawChronicleStar(ctx, cx, cy, rOuter, color) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.fillStyle = color
    ctx.beginPath()
    for (var i = 0; i < 16; i++) {
      var r = i % 2 === 0 ? rOuter : rOuter * 0.42
      var a = (Math.PI * 2 * i) / 16 - Math.PI / 2
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  function drawScythe(ctx, cx, cy, flip) {
    ctx.save()
    ctx.translate(cx, cy)
    if (flip) ctx.scale(-1, 1)
    ctx.rotate(-0.62)
    // wooden haft
    var haft = ctx.createLinearGradient(0, -210, 0, 210)
    haft.addColorStop(0, '#5b2d16')
    haft.addColorStop(0.5, '#2c1309')
    haft.addColorStop(1, '#160905')
    ctx.fillStyle = haft
    rr(ctx, -11, -200, 22, 415, 10)
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#090402'
    ctx.stroke()
    ctx.strokeStyle = 'rgba(196,120,64,0.55)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-5, -180)
    ctx.lineTo(-5, 180)
    ctx.stroke()
    // curved blade
    ctx.beginPath()
    ctx.moveTo(-6, -196)
    ctx.quadraticCurveTo(128, -235, 176, -92)
    ctx.quadraticCurveTo(94, -142, -4, -138)
    ctx.closePath()
    var blade = ctx.createLinearGradient(-10, -200, 150, -110)
    blade.addColorStop(0, '#f4f6fb')
    blade.addColorStop(0.45, '#b8c1d4')
    blade.addColorStop(0.75, '#6d778d')
    blade.addColorStop(1, '#30364a')
    ctx.fillStyle = blade
    ctx.fill()
    ctx.lineWidth = 7
    ctx.strokeStyle = '#1b1014'
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ctx.beginPath()
    ctx.moveTo(4, -180)
    ctx.quadraticCurveTo(106, -205, 148, -116)
    ctx.stroke()
    // fresh blood along the cutting edge
    ctx.lineWidth = 9
    ctx.strokeStyle = 'rgba(193,18,43,0.88)'
    ctx.beginPath()
    ctx.moveTo(140, -96)
    ctx.quadraticCurveTo(84, -134, 12, -142)
    ctx.stroke()
    ctx.restore()
  }

  function drawSkull(ctx, cx, cy, s) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(s, s)

    // necro green halo
    var halo = ctx.createRadialGradient(0, 0, 40, 0, 0, 210)
    halo.addColorStop(0, 'rgba(157,255,58,0.34)')
    halo.addColorStop(0.55, 'rgba(122,43,214,0.16)')
    halo.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(0, 0, 210, 0, Math.PI * 2)
    ctx.fill()

    // cranium
    ctx.beginPath()
    ctx.ellipse(0, -16, 124, 116, 0, 0, Math.PI * 2)
    var bone = ctx.createLinearGradient(-90, -120, 90, 120)
    bone.addColorStop(0, '#fff9e8')
    bone.addColorStop(0.42, '#e6dcc0')
    bone.addColorStop(0.78, '#b3a681')
    bone.addColorStop(1, '#6b5f45')
    ctx.fillStyle = bone
    ctx.fill()
    ctx.lineWidth = 10
    ctx.strokeStyle = '#1b130b'
    ctx.stroke()

    // jaw
    ctx.beginPath()
    ctx.moveTo(-72, 42)
    ctx.quadraticCurveTo(-86, 96, -62, 128)
    ctx.lineTo(62, 128)
    ctx.quadraticCurveTo(86, 96, 72, 42)
    ctx.closePath()
    ctx.fillStyle = '#d8ccad'
    ctx.fill()
    ctx.stroke()

    // cheek shadows
    ctx.fillStyle = 'rgba(34,24,12,0.32)'
    ctx.beginPath()
    ctx.ellipse(-84, 36, 26, 40, 0.35, 0, Math.PI * 2)
    ctx.ellipse(84, 36, 26, 40, -0.35, 0, Math.PI * 2)
    ctx.fill()

    // eye sockets with glowing necro green
    function eye(ex, ey, rot) {
      ctx.save()
      ctx.translate(ex, ey)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.ellipse(0, 0, 36, 32, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#070c04'
      ctx.fill()
      ctx.lineWidth = 6
      ctx.strokeStyle = '#261b0d'
      ctx.stroke()
      var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34)
      glow.addColorStop(0, 'rgba(196,255,106,1)')
      glow.addColorStop(0.34, 'rgba(157,255,58,0.9)')
      glow.addColorStop(0.72, 'rgba(82,204,34,0.36)')
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(0, 0, 34, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0b1a05'
      ctx.beginPath()
      ctx.arc(0, 0, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#eaffb8'
      ctx.beginPath()
      ctx.arc(-4, -5, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    eye(-47, -22, 0.16)
    eye(47, -22, -0.16)

    // nose cavity
    ctx.beginPath()
    ctx.moveTo(0, 2)
    ctx.lineTo(-24, 58)
    ctx.quadraticCurveTo(0, 44, 24, 58)
    ctx.closePath()
    ctx.fillStyle = '#170f08'
    ctx.fill()

    // teeth
    ctx.strokeStyle = '#22170c'
    ctx.lineWidth = 7
    for (var t = -44; t <= 44; t += 22) {
      ctx.beginPath()
      ctx.moveTo(t, 74)
      ctx.lineTo(t, 126)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(-62, 98)
    ctx.quadraticCurveTo(0, 108, 62, 98)
    ctx.lineWidth = 6
    ctx.stroke()

    // forehead cracks
    ctx.strokeStyle = 'rgba(36,22,10,0.65)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-18, -126)
    ctx.lineTo(-6, -92)
    ctx.lineTo(-22, -72)
    ctx.lineTo(-10, -50)
    ctx.stroke()

    // blood drips from the jaw
    ctx.fillStyle = 'rgba(193,18,43,0.94)'
    var drips = [
      [-34, 130, 11, 52],
      [10, 132, 8, 34],
      [44, 126, 9, 42],
    ]
    for (var d = 0; d < drips.length; d++) {
      var dr = drips[d]
      ctx.beginPath()
      ctx.ellipse(dr[0], dr[1] + dr[3] / 2, dr[2], dr[3] / 2 + 8, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(dr[0], dr[1] + dr[3] + 13, dr[2] * 0.62, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function buildEmilClothCanvas() {
    var W = 1047
    var H = 546
    var c = document.createElement('canvas')
    c.width = W
    c.height = H
    var ctx = c.getContext('2d')

    // tattered ebony runner behind the crest
    var panel = ctx.createLinearGradient(0, 0, 0, H)
    panel.addColorStop(0, 'rgba(14,7,12,0.9)')
    panel.addColorStop(0.5, 'rgba(24,8,16,0.86)')
    panel.addColorStop(1, 'rgba(9,4,8,0.92)')
    rr(ctx, 22, 18, W - 44, H - 36, 44)
    ctx.fillStyle = panel
    ctx.fill()

    // vignette + leather grain
    ctx.save()
    rr(ctx, 22, 18, W - 44, H - 36, 44)
    ctx.clip()
    var vg = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, W * 0.62)
    vg.addColorStop(0, 'rgba(120,22,44,0.3)')
    vg.addColorStop(0.62, 'rgba(60,10,26,0.14)')
    vg.addColorStop(1, 'rgba(0,0,0,0.55)')
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'
    ctx.lineWidth = 2
    for (var s = -H; s < W; s += 26) {
      ctx.beginPath()
      ctx.moveTo(s, 0)
      ctx.lineTo(s + H, H)
      ctx.stroke()
    }
    // blood splashes
    ctx.fillStyle = 'rgba(160,14,36,0.5)'
    var splashes = [
      [96, 474, 62, 24],
      [912, 58, 70, 22],
      [60, 76, 42, 16],
      [986, 468, 52, 18],
    ]
    for (var sp = 0; sp < splashes.length; sp++) {
      ctx.beginPath()
      ctx.ellipse(splashes[sp][0], splashes[sp][1], splashes[sp][2], splashes[sp][3], -0.3, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()

    // ornate double frame
    rr(ctx, 34, 30, W - 68, H - 60, 34)
    ctx.lineWidth = 12
    ctx.strokeStyle = '#c7b68f'
    ctx.stroke()
    rr(ctx, 46, 42, W - 92, H - 84, 26)
    ctx.lineWidth = 6
    ctx.strokeStyle = '#8c0f22'
    ctx.stroke()
    rr(ctx, 36, 32, W - 72, H - 64, 32)
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(157,255,58,0.5)'
    ctx.stroke()

    // corner sigils
    drawChronicleStar(ctx, 84, 80, 26, '#d4c39b')
    drawChronicleStar(ctx, W - 84, 80, 26, '#d4c39b')
    drawChronicleStar(ctx, 84, H - 80, 26, '#d4c39b')
    drawChronicleStar(ctx, W - 84, H - 80, 26, '#d4c39b')
    drawChronicleStar(ctx, 84, 80, 11, '#9dff3a')
    drawChronicleStar(ctx, W - 84, 80, 11, '#9dff3a')
    drawChronicleStar(ctx, 84, H - 80, 11, '#9dff3a')
    drawChronicleStar(ctx, W - 84, H - 80, 11, '#9dff3a')

    // crossed scythes + skull crest on the left
    drawScythe(ctx, 246, 282, false)
    drawScythe(ctx, 246, 282, true)
    drawSkull(ctx, 246, 276, 1.04)

    // title block on the right
    var tx = 716
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'

    function boneTitle(text, y, size, spacing) {
      ctx.save()
      ctx.font = '900 ' + size + 'px Tahoma, "Arial Black", Arial, sans-serif'
      if ('letterSpacing' in ctx) ctx.letterSpacing = spacing || '0px'
      // green necro backglow
      ctx.shadowColor = '#9dff3a'
      ctx.shadowBlur = 26
      ctx.fillStyle = 'rgba(157,255,58,0.35)'
      ctx.fillText(text, tx, y)
      ctx.shadowBlur = 0
      // crimson outer outline
      ctx.lineWidth = Math.max(16, size * 0.14)
      ctx.strokeStyle = '#7a0a1c'
      ctx.strokeText(text, tx, y)
      // ebony edge
      ctx.lineWidth = Math.max(8, size * 0.065)
      ctx.strokeStyle = '#1c0906'
      ctx.strokeText(text, tx, y)
      // bone fill
      var fill = ctx.createLinearGradient(0, y - size * 0.52, 0, y + size * 0.52)
      fill.addColorStop(0, '#fffdf4')
      fill.addColorStop(0.35, '#f1e7cc')
      fill.addColorStop(0.7, '#c8b993')
      fill.addColorStop(1, '#8a7a58')
      ctx.fillStyle = fill
      ctx.fillText(text, tx, y)
      // top bevel glint
      ctx.lineWidth = Math.max(2, size * 0.015)
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'
      ctx.strokeText(text, tx, y - size * 0.025)
      ctx.restore()
    }

    boneTitle('EMIL', 178, 156, '4px')
    boneTitle("OWELL'S", 330, 142, '2px')

    // divider with runes
    ctx.strokeStyle = '#c7b68f'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(486, 414)
    ctx.lineTo(628, 414)
    ctx.moveTo(804, 414)
    ctx.lineTo(946, 414)
    ctx.stroke()
    ctx.fillStyle = '#9dff3a'
    ctx.font = '700 44px Tahoma, Arial, sans-serif'
    ctx.shadowColor = '#9dff3a'
    ctx.shadowBlur = 14
    ctx.fillText('\u2620', 665, 414)
    ctx.fillText('\u2020', 716, 412)
    ctx.fillText('\u2620', 767, 414)
    ctx.shadowBlur = 0

    // subtitle
    ctx.font = '700 46px Tahoma, Arial, sans-serif'
    ctx.lineWidth = 9
    ctx.strokeStyle = '#1c0906'
    ctx.strokeText('TACO MALDITO  \u00b7  8 / 8 / 8', tx, 474)
    var subFill = ctx.createLinearGradient(0, 448, 0, 500)
    subFill.addColorStop(0, '#e9ffb4')
    subFill.addColorStop(0.55, '#9dff3a')
    subFill.addColorStop(1, '#3c9a1c')
    ctx.fillStyle = subFill
    ctx.fillText('TACO MALDITO  \u00b7  8 / 8 / 8', tx, 474)

    return c
  }

  function applyCloth() {
    if (applied) return true
    try {
      var plp = window.__PLP
      if (!plp || !plp.game || !plp.game.cache) return false
      var images = plp.game.cache._cache && plp.game.cache._cache.image
      if (!images) return false
      var entry = images['pak_prints']
      if (!entry || !entry.data || !entry.frameData) return false
      var fd = entry.frameData
      var frames = fd._frames || fd
      var names = []
      try {
        names = (plp.ER && plp.ER.screenGame && plp.ER.screenGame.printsNames) || []
      } catch (e) {}
      var idx = names.indexOf(PRINT_ID)
      if (idx < 0) idx = FALLBACK_INDEX
      var frame = frames[String(idx)] || frames[idx]
      if (!frame || !frame.width || !frame.height) return false
      var src = entry.data
      var w = src.width
      var h = src.height
      if (!w || !h) return false

      var atlas = document.createElement('canvas')
      atlas.width = w
      atlas.height = h
      var actx = atlas.getContext('2d')
      actx.drawImage(src, 0, 0)

      var art = buildEmilClothCanvas()
      actx.clearRect(frame.x, frame.y, frame.width, frame.height)
      actx.imageSmoothingEnabled = true
      actx.imageSmoothingQuality = 'high'
      actx.drawImage(art, 0, 0, art.width, art.height, frame.x, frame.y, frame.width, frame.height)

      entry.data = atlas
      var base = entry.base
      if (base) {
        base.source = atlas
        base.width = w
        base.height = h
        try {
          if (typeof base.dirty === 'function') base.dirty()
          else if (base._dirty) base._dirty[0] = true
        } catch (e) {}
      }
      applied = true
      return true
    } catch (error) {
      return false
    }
  }

  var timer = setInterval(function () {
    if (applyCloth()) clearInterval(timer)
  }, 250)
  if (applyCloth()) clearInterval(timer)
})()
