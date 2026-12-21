(function () {
  'use strict'

  var T = {
    autoInvincible: false,
    aimUltra: false,
    magnet: false,
    potMode: false,
    trophiesAll: false,
    pocketK: 1,
    speed: 1,
  }

  var plp = null
  var game = null
  var Phaser = null
  var built = false

  /* ------------------------------------------------------------------ *
   * Canvas texture builders (Phaser-3D look: extrusion, bevel, neon)
   * ------------------------------------------------------------------ */

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  function buildTrollHudButton() {
    var c = document.createElement('canvas')
    c.width = 150
    c.height = 150
    var x = c.getContext('2d')
    // extrusion / shadow
    rr(x, 12, 34, 126, 104, 30)
    x.fillStyle = '#03140a'
    x.fill()
    rr(x, 10, 22, 130, 108, 30)
    x.fillStyle = '#0a3b1d'
    x.fill()
    // face
    var g = x.createLinearGradient(0, 12, 0, 122)
    g.addColorStop(0, '#e9ff6a')
    g.addColorStop(0.35, '#8dff3b')
    g.addColorStop(0.7, '#2fd34b')
    g.addColorStop(1, '#0c8f3a')
    rr(x, 8, 10, 134, 112, 30)
    x.fillStyle = g
    x.fill()
    // gloss
    x.save()
    rr(x, 8, 10, 134, 112, 30)
    x.clip()
    var gl = x.createLinearGradient(0, 10, 0, 70)
    gl.addColorStop(0, 'rgba(255,255,255,0.75)')
    gl.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = gl
    x.beginPath()
    x.ellipse(75, 26, 62, 30, 0, 0, Math.PI * 2)
    x.fill()
    x.restore()
    // border
    rr(x, 8, 10, 134, 112, 30)
    x.lineWidth = 5
    x.strokeStyle = '#052a12'
    x.stroke()
    rr(x, 13, 15, 124, 102, 26)
    x.lineWidth = 2
    x.strokeStyle = 'rgba(255,255,255,0.55)'
    x.stroke()
    // 3D TROLL letters
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '900 31px Tahoma, Arial, sans-serif'
    x.lineJoin = 'round'
    for (var d = 4; d >= 1; d--) {
      x.fillStyle = '#0a3a17'
      x.fillText('TROLL', 75, 68 + d)
    }
    x.lineWidth = 7
    x.strokeStyle = '#04220d'
    x.strokeText('TROLL', 75, 68)
    var tg = x.createLinearGradient(0, 48, 0, 88)
    tg.addColorStop(0, '#2a0b4a')
    tg.addColorStop(1, '#12021f')
    x.fillStyle = tg
    x.fillText('TROLL', 75, 68)
    x.lineWidth = 1.5
    x.strokeStyle = 'rgba(255,255,255,0.5)'
    x.strokeText('TROLL', 75, 66.5)
    return c
  }

  // Wood grain sampled directly from the level 1 table sprite (pak_tables frame).
  var panelWoodReady = false

  function tableWoodTile() {
    try {
      var ER = plp && plp.ER
      var table = ER && ER.screenGame && ER.screenGame.table
      var src = table && table.texture && table.texture.baseTexture && table.texture.baseTexture.source
      var fr = table && table.texture && table.texture.frame
      if (!src || !src.width || !fr || !fr.width) return null
      var strips = [
        [fr.x + 140, fr.y + 24, 330, 42],
        [fr.x + 665, fr.y + 24, 330, 42],
        [fr.x + 140, fr.y + 591, 330, 36],
        [fr.x + 665, fr.y + 591, 330, 36],
      ]
      var tile = document.createElement('canvas')
      tile.width = 660
      tile.height = 82
      var tx = tile.getContext('2d')
      tx.imageSmoothingEnabled = true
      tx.imageSmoothingQuality = 'high'
      tx.drawImage(src, strips[0][0], strips[0][1], strips[0][2], strips[0][3], 0, 0, 330, 41)
      tx.save()
      tx.translate(660, 0)
      tx.scale(-1, 1)
      tx.drawImage(src, strips[1][0], strips[1][1], strips[1][2], strips[1][3], 0, 0, 330, 41)
      tx.restore()
      tx.save()
      tx.translate(330, 41)
      tx.scale(-1, 1)
      tx.drawImage(src, strips[2][0], strips[2][1], strips[2][2], strips[2][3], 0, 0, 330, 41)
      tx.restore()
      tx.drawImage(src, strips[3][0], strips[3][1], strips[3][2], strips[3][3], 330, 41, 330, 41)
      return tile
    } catch (error) {
      return null
    }
  }

  function drawFallbackWood(x, ox, oy, w, h) {
    var base = x.createLinearGradient(ox, oy, ox, oy + h)
    base.addColorStop(0, '#8c5629')
    base.addColorStop(0.5, '#74441f')
    base.addColorStop(1, '#563016')
    x.fillStyle = base
    x.fillRect(ox, oy, w, h)
    for (var i = 0; i < 46; i++) {
      var yy = oy + ((i * 53) % h)
      x.strokeStyle = i % 3 === 0 ? 'rgba(48,22,8,0.35)' : 'rgba(255,196,130,0.12)'
      x.lineWidth = i % 4 === 0 ? 2.4 : 1.3
      x.beginPath()
      for (var xx = ox; xx <= ox + w; xx += 24) {
        var wave = Math.sin((xx + i * 31) / 90) * 4 + Math.sin((xx + i * 11) / 33) * 1.5
        if (xx === ox) x.moveTo(xx, yy + wave)
        else x.lineTo(xx, yy + wave)
      }
      x.stroke()
    }
  }

  function fillWoodFace(x, ox, oy, w, h) {
    var tile = tableWoodTile()
    panelWoodReady = !!tile
    if (tile) {
      var pat = x.createPattern(tile, 'repeat')
      x.save()
      x.translate(ox, oy)
      x.fillStyle = pat
      x.fillRect(0, 0, w, h)
      x.restore()
    } else {
      drawFallbackWood(x, ox, oy, w, h)
    }
  }

  function buildPanel(w, h) {
    var c = document.createElement('canvas')
    c.width = w + 40
    c.height = h + 40
    var x = c.getContext('2d')
    var ox = 20
    var oy = 20
    // drop shadow / extruded slab
    rr(x, ox + 6, oy + 16, w, h, 34)
    x.fillStyle = 'rgba(5,2,0,0.8)'
    x.fill()
    // carved outer rail
    rr(x, ox - 7, oy - 7, w + 14, h + 14, 36)
    var edge = x.createLinearGradient(0, oy - 7, 0, oy + h + 7)
    edge.addColorStop(0, '#6b3b19')
    edge.addColorStop(0.5, '#47240d')
    edge.addColorStop(1, '#251106')
    x.fillStyle = edge
    x.fill()
    x.lineWidth = 3
    x.strokeStyle = 'rgba(0,0,0,0.55)'
    x.stroke()
    // wood face, same grain as the level 1 table
    x.save()
    rr(x, ox, oy, w, h, 30)
    x.clip()
    fillWoodFace(x, ox, oy, w, h)
    // depth shading + vignette
    var shade = x.createLinearGradient(0, oy, 0, oy + h)
    shade.addColorStop(0, 'rgba(22,9,2,0.34)')
    shade.addColorStop(0.12, 'rgba(255,206,140,0.1)')
    shade.addColorStop(0.55, 'rgba(255,206,140,0.02)')
    shade.addColorStop(1, 'rgba(10,4,0,0.46)')
    x.fillStyle = shade
    x.fillRect(ox, oy, w, h)
    var rg = x.createRadialGradient(ox + w / 2, oy + h / 2, Math.min(w, h) * 0.22, ox + w / 2, oy + h / 2, Math.max(w, h) * 0.7)
    rg.addColorStop(0, 'rgba(0,0,0,0)')
    rg.addColorStop(0.7, 'rgba(0,0,0,0.06)')
    rg.addColorStop(1, 'rgba(0,0,0,0.44)')
    x.fillStyle = rg
    x.fillRect(ox, oy, w, h)
    // darker header band
    var hg = x.createLinearGradient(0, oy, 0, oy + 108)
    hg.addColorStop(0, 'rgba(26,10,3,0.5)')
    hg.addColorStop(1, 'rgba(26,10,3,0)')
    x.fillStyle = hg
    x.fillRect(ox, oy, w, 108)
    // inset for the option rows, keeps the labels readable over the grain
    rr(x, ox + 26, oy + 116, w - 52, h - 174, 24)
    x.fillStyle = 'rgba(24,10,3,0.26)'
    x.fill()
    x.lineWidth = 2
    x.strokeStyle = 'rgba(255,208,140,0.2)'
    x.stroke()
    x.restore()
    // bevel highlights
    rr(x, ox + 2, oy + 2, w - 4, h - 4, 28)
    x.lineWidth = 5
    x.strokeStyle = 'rgba(255,214,150,0.5)'
    x.stroke()
    rr(x, ox, oy, w, h, 30)
    x.lineWidth = 6
    x.strokeStyle = '#2c1307'
    x.stroke()
    rr(x, ox + 8, oy + 8, w - 16, h - 16, 23)
    x.lineWidth = 2
    x.strokeStyle = 'rgba(0,0,0,0.42)'
    x.stroke()
    // brass studs along the rail, echoing the pocket castings
    var studs = [
      [ox + 28, oy + 28], [ox + w - 28, oy + 28],
      [ox + 28, oy + h - 28], [ox + w - 28, oy + h - 28],
    ]
    for (var s = 0; s < studs.length; s++) {
      var sg = x.createRadialGradient(studs[s][0] - 3, studs[s][1] - 3, 1, studs[s][0], studs[s][1], 10)
      sg.addColorStop(0, '#fff0b8')
      sg.addColorStop(0.55, '#d59b3d')
      sg.addColorStop(1, '#6d3c10')
      x.beginPath()
      x.arc(studs[s][0], studs[s][1], 8, 0, Math.PI * 2)
      x.fillStyle = sg
      x.fill()
      x.lineWidth = 2
      x.strokeStyle = '#2b1406'
      x.stroke()
    }
    return c
  }

  function buildBtn3d(top, bottom, border) {
    var W = 340
    var H = 74
    var c = document.createElement('canvas')
    c.width = W
    c.height = H
    var x = c.getContext('2d')
    var p = 6
    // extrusion
    rr(x, p, p + 7, W - p * 2, H - p * 2 - 6, 22)
    x.fillStyle = border
    x.fill()
    rr(x, p, p, W - p * 2, H - p * 2 - 6, 22)
    var g = x.createLinearGradient(0, p, 0, H - p)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    x.fillStyle = g
    x.fill()
    x.save()
    rr(x, p, p, W - p * 2, H - p * 2 - 6, 22)
    x.clip()
    var gl = x.createLinearGradient(0, p, 0, 34)
    gl.addColorStop(0, 'rgba(255,255,255,0.55)')
    gl.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = gl
    x.fillRect(p, p, W - p * 2, 30)
    x.restore()
    rr(x, p, p, W - p * 2, H - p * 2 - 6, 22)
    x.lineWidth = 3
    x.strokeStyle = 'rgba(255,255,255,0.55)'
    x.stroke()
    return c
  }

  function buildToggle(on) {
    var W = 112
    var H = 52
    var c = document.createElement('canvas')
    c.width = W
    c.height = H
    var x = c.getContext('2d')
    rr(x, 4, 8, W - 8, H - 12, 24)
    x.fillStyle = on ? '#0e5f2a' : '#241a35'
    x.fill()
    if (on) {
      x.save()
      rr(x, 4, 8, W - 8, H - 12, 24)
      x.clip()
      var g = x.createLinearGradient(0, 0, W, 0)
      g.addColorStop(0, '#0e5f2a')
      g.addColorStop(1, '#3dff6e')
      x.fillStyle = g
      x.fillRect(0, 0, W, H)
      x.restore()
    }
    rr(x, 4, 8, W - 8, H - 12, 24)
    x.lineWidth = 3
    x.strokeStyle = on ? '#8dff9c' : '#5b4a7a'
    x.stroke()
    var kx = on ? W - 30 : 30
    var kg = x.createRadialGradient(kx - 6, 20, 3, kx, 26, 18)
    kg.addColorStop(0, '#ffffff')
    kg.addColorStop(1, on ? '#b6ff3b' : '#9c86c4')
    x.beginPath()
    x.arc(kx, 26, 17, 0, Math.PI * 2)
    x.fillStyle = kg
    x.fill()
    x.lineWidth = 2
    x.strokeStyle = 'rgba(0,0,0,0.5)'
    x.stroke()
    return c
  }

  function buildTrack() {
    var c = document.createElement('canvas')
    c.width = 320
    c.height = 20
    var x = c.getContext('2d')
    rr(x, 2, 4, 316, 12, 6)
    x.fillStyle = '#0a0517'
    x.fill()
    x.lineWidth = 2
    x.strokeStyle = '#5b3b8a'
    x.stroke()
    return c
  }

  function buildKnob() {
    var c = document.createElement('canvas')
    c.width = 40
    c.height = 40
    var x = c.getContext('2d')
    var g = x.createRadialGradient(15, 13, 3, 20, 20, 19)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.5, '#b6ff3b')
    g.addColorStop(1, '#0b8f2f')
    x.beginPath()
    x.arc(20, 20, 17, 0, Math.PI * 2)
    x.fillStyle = g
    x.fill()
    x.lineWidth = 3
    x.strokeStyle = '#04220d'
    x.stroke()
    x.beginPath()
    x.arc(20, 20, 8, 0, Math.PI * 2)
    x.fillStyle = 'rgba(10,40,16,0.85)'
    x.fill()
    return c
  }

  function buildPixel() {
    var c = document.createElement('canvas')
    c.width = 4
    c.height = 4
    var x = c.getContext('2d')
    x.fillStyle = '#000000'
    x.fillRect(0, 0, 4, 4)
    return c
  }

  function addCanvasTexture(key, canvas) {
    try {
      if (!game.cache.checkImageKey(key)) game.cache.addImage(key, '', canvas)
    } catch (error) {}
  }

  var TEX = {
    hud: 'plp_troll_hud',
    panel: 'plp_troll_panel',
    btnPurple: 'plp_troll_btn_purple',
    btnRed: 'plp_troll_btn_red',
    btnGreen: 'plp_troll_btn_green',
    btnGold: 'plp_troll_btn_gold',
    toggleOn: 'plp_troll_toggle_on',
    toggleOff: 'plp_troll_toggle_off',
    track: 'plp_troll_track',
    knob: 'plp_troll_knob',
    px: 'plp_troll_px',
    socket: 'plp_troll_socket',
  }

  /* ------------------------------------------------------------------ *
   * UI references
   * ------------------------------------------------------------------ */
  var ui = {
    hud: null,
    hudBtn: null,
    hudTxt: null,
    panel: null,
    panelBg: null,
    toggles: {},
    sliders: {},
    buttons: {},
    backdrop: null,
    overlay: null,
    potHint: null,
    panelToast: null,
  }

  var PANEL_W = 760
  var PANEL_H = 800
  var PANEL_CX = 600
  var PANEL_CY = 520

  function setInputTree(root, enabled) {
    if (!root) return
    if (root.__plpInteractive) {
      root.inputEnabled = enabled
      return
    }
    if (root.children) {
      for (var i = 0; i < root.children.length; i++) setInputTree(root.children[i], enabled)
    }
  }

  function markInteractive(o) {
    o.inputEnabled = true
    o.__plpInteractive = true
    return o
  }

  function mkText(x, y, str, size, fill, extra) {
    var style = { font: 'Tahoma', fontStyle: 'bold', fontSize: size + 'px', fill: fill || '#ffffff' }
    if (extra) for (var k in extra) style[k] = extra[k]
    var t = game.add.text(x, y, str, style)
    return t
  }

  function makeToggle(y, label, key, onChange) {
    var row = game.add.group()
    row.x = 0
    row.y = y
    var lbl = mkText(-330, 0, label, 22, '#fff2d6')
    lbl.anchor.set(0, 0.5)
    lbl.setShadow(0, 2, 'rgba(24,9,2,0.9)', 0, true, true)
    row.addChild(lbl)
    var img = game.add.image(236, 0, TEX.toggleOff)
    img.anchor.set(0.5)
    markInteractive(img)
    var stateTxt = mkText(302, 0, 'OFF', 20, '#f2cf9d')
    stateTxt.anchor.set(0.5)
    row.addChild(img)
    row.addChild(stateTxt)
    var ctl = { img: img, txt: stateTxt, label: lbl, value: false }
    img.events.onInputOver.add(function () { img.scale.set(1.06) })
    img.events.onInputOut.add(function () { img.scale.set(1) })
    img.events.onInputUp.add(function () {
      ctl.value = !ctl.value
      syncToggle(ctl, key)
      try { plp.E6.playSound('clck') } catch (e) {}
      if (onChange) onChange(ctl.value)
    })
    ui.toggles[key] = ctl
    return row
  }

  function syncToggle(ctl, key) {
    ctl.img.loadTexture(ctl.value ? TEX.toggleOn : TEX.toggleOff)
    ctl.txt.setText(ctl.value ? 'ON' : 'OFF')
    ctl.txt.fill = ctl.value ? '#b6ff3b' : '#f2cf9d'
    ctl.label.fill = ctl.value ? '#ffffff' : '#fff2d6'
  }

  function makeSlider(y, label, key, min, max, step, fmt, onChange) {
    var row = game.add.group()
    row.x = 0
    row.y = y
    var lbl = mkText(-330, 0, label, 22, '#fff2d6')
    lbl.anchor.set(0, 0.5)
    lbl.setShadow(0, 2, 'rgba(24,9,2,0.9)', 0, true, true)
    row.addChild(lbl)
    var track = game.add.image(104, 0, TEX.track)
    track.anchor.set(0.5, 0.5)
    track.scale.set(0.82, 1)
    markInteractive(track)
    row.addChild(track)
    var fill = game.add.graphics(0, 0)
    row.addChild(fill)
    var knob = game.add.image(104 - 131, 0, TEX.knob)
    knob.anchor.set(0.5)
    markInteractive(knob)
    knob.scale.set(0.86)
    row.addChild(knob)
    var val = mkText(296, 0, '', 21, '#ffe667')
    val.setShadow(0, 2, 'rgba(24,9,2,0.9)', 0, true, true)
    val.anchor.set(0.5)
    row.addChild(val)
    var ctl = {
      row: row,
      fill: fill,
      knob: knob,
      txt: val,
      label: lbl,
      min: min, max: max, step: step, value: min, fmt: fmt, few: 0,
      cx: 104,
      halfW: 131,
    }
    // row is inside panel group whose origin is panel center => world coords are panel pos + local
    ctl.worldX = 104
    ctl.worldY = y
    ui.sliders[key] = ctl
    ctl.key = key
    ctl.onChange = onChange
    return row
  }

  function setSliderVisual(s) {
    var t = (s.value - s.min) / (s.max - s.min)
    if (!isFinite(t)) t = 0
    t = Math.max(0, Math.min(1, t))
    var x = s.cx - s.halfW + t * s.halfW * 2
    s.knob.x = x
    s.fill.clear()
    s.fill.lineStyle(9, 0x39ff14, 0.85)
    s.fill.moveTo(s.cx - s.halfW, 0)
    s.fill.lineTo(x, 0)
    s.txt.setText(s.fmt(s.value))
  }

  function setSliderValue(s, v) {
    var step = s.step || 0.01
    v = Math.round(v / step) * step
    v = Math.max(s.min, Math.min(s.max, v))
    v = Math.round(v * 100) / 100
    if (v === s.value) return
    s.value = v
    setSliderVisual(s)
    if (s.onChange) s.onChange(v)
  }

  function makeButton(y, label, colorKey, onClick) {
    var row = game.add.group()
    row.x = 0
    row.y = y
    var img = game.add.image(0, 0, colorKey)
    img.anchor.set(0.5)
    img.scale.set(1.22)
    markInteractive(img)
    row.addChild(img)
    var lbl = mkText(0, -2, label, 23, '#ffffff')
    lbl.anchor.set(0.5)
    lbl.setShadow(0, 2, 'rgba(0,0,0,0.7)', 0, true, true)
    row.addChild(lbl)
    img.events.onInputOver.add(function () { img.scale.set(1.28); lbl.scale.set(1.04) })
    img.events.onInputOut.add(function () { img.scale.set(1.22); lbl.scale.set(1) })
    img.events.onInputUp.add(function () {
      try { plp.E6.playSound('clck') } catch (e) {}
      onClick()
    })
    return row
  }

  function buildUI() {
    if (built) return
    addCanvasTexture(TEX.hud, buildTrollHudButton())
    addCanvasTexture(TEX.panel, buildPanel(PANEL_W, PANEL_H))
    addCanvasTexture(TEX.btnPurple, buildBtn3d('#a85cff', '#4a109e', '#1d0638'))
    addCanvasTexture(TEX.btnRed, buildBtn3d('#ff5a78', '#96122c', '#3d0410'))
    addCanvasTexture(TEX.btnGreen, buildBtn3d('#6dff8a', '#0c8f35', '#04320f'))
    addCanvasTexture(TEX.btnGold, buildBtn3d('#ffe667', '#b06a00', '#422200'))
    addCanvasTexture(TEX.toggleOn, buildToggle(true))
    addCanvasTexture(TEX.toggleOff, buildToggle(false))
    addCanvasTexture(TEX.track, buildTrack())
    addCanvasTexture(TEX.knob, buildKnob())
    addCanvasTexture(TEX.px, buildPixel())

    // --- HUD TROLL button (bottom-right row, next to the other buttons) ---
    ui.hud = game.add.group()
    ui.hud.x = 876
    ui.hud.y = 1008
    ui.hudBtn = game.add.image(0, 0, TEX.hud)
    ui.hudBtn.anchor.set(0.5)
    ui.hudBtn.scale.set(0.46)
    ui.hudBtn.inputEnabled = true
    ui.hudBtn.__plpInteractive = true
    ui.hud.addChild(ui.hudBtn)
    ui.hudBtn.events.onInputUp.add(function () {
      try { plp.E6.playSound('clck') } catch (e) {}
      setPanelVisible(!ui.panel.visible)
    })
    ui.hud.visible = false
    ui.hudBtn.inputEnabled = false

    // --- Ultra aim overlay (drawn above the table, below the panel) ---
    ui.overlay = game.add.graphics(0, 0)

    // --- Backdrop + Panel ---
    ui.backdrop = game.add.image(600, 525, TEX.px)
    ui.backdrop.width = 1200
    ui.backdrop.height = 1050
    ui.backdrop.alpha = 0.55
    ui.backdrop.inputEnabled = true
    ui.backdrop.visible = false
    ui.backdrop.events.onInputUp.add(function () {})

    ui.panel = game.add.group()
    ui.panel.x = PANEL_CX
    ui.panel.y = PANEL_CY
    ui.panelBg = game.add.image(0, 0, TEX.panel)
    ui.panelBg.anchor.set(0.5)
    ui.panelBg.inputEnabled = true
    ui.panel.addChild(ui.panelBg)

    var title = mkText(0, -PANEL_H / 2 + 48, 'TROLL', 52, '#ffe6a3', { stroke: '#2a1205', strokeThickness: 10 })
    title.anchor.set(0.5)
    title.setShadow(0, 4, 'rgba(0,0,0,0.8)', 0, true, true)
    ui.panel.addChild(title)
    var sub = mkText(0, -PANEL_H / 2 + 92, 'MENU SECRETO  ·  PHASER 3D', 18, '#ffd9a6', { stroke: '#2a1205', strokeThickness: 4 })
    sub.anchor.set(0.5)
    ui.panel.addChild(sub)

    // close button
    var closeBg = game.add.image(PANEL_W / 2 - 52, -PANEL_H / 2 + 48, TEX.btnRed)
    closeBg.anchor.set(0.5)
    closeBg.scale.set(0.3)
    markInteractive(closeBg)
    ui.panel.addChild(closeBg)
    var closeTxt = mkText(PANEL_W / 2 - 52, -PANEL_H / 2 + 46, 'X', 30, '#ffffff')
    closeTxt.anchor.set(0.5)
    ui.panel.addChild(closeTxt)
    closeBg.events.onInputUp.add(function () { setPanelVisible(false) })

    // rows (8 options)
    var startY = -PANEL_H / 2 + 156
    var gap = 70
    ui.panel.addChild(
      makeToggle(startY + gap * 0, '1 · MODO AUTOMATICO INVENCIBLE', 'autoInvincible', function (v) {
        T.autoInvincible = v
        applyAutoInvincible()
      }),
    )
    ui.panel.addChild(
      makeToggle(startY + gap * 1, '2 · AIM PREDICTIVO ULTRA', 'aimUltra', function (v) {
        T.aimUltra = v
      }),
    )
    ui.panel.addChild(
      makeSlider(startY + gap * 2, '3 · TAMANO TRONERAS', 'pockets', 0.5, 3.5, 0.05, function (v) {
        return 'x' + v.toFixed(2)
      }, function (v) {
        T.pocketK = v
        applyPocketSize()
      }),
    )
    ui.panel.addChild(
      makeSlider(startY + gap * 3, '4 · VELOCIDAD JUEGO', 'speed', 0.26, 12, 0.01, function (v) {
        return v.toFixed(2) + 'x'
      }, function (v) {
        T.speed = v
      }),
    )
    ui.panel.addChild(
      makeToggle(startY + gap * 4, '5 · TRONERAS IMAN', 'magnet', function (v) {
        T.magnet = v
      }),
    )
    ui.panel.addChild(
      makeButton(startY + gap * 5 + 24, '6 · DESCONECTAR RIVAL Y GANAR', TEX.btnRed, function () {
        setPanelVisible(false)
        try {
          plp.ctrl.winDisconnect()
        } catch (e) {}
      }),
    )
    ui.panel.addChild(
      makeButton(startY + gap * 6 + 24, '7 · GANAR TODOS LOS TROFEOS', TEX.btnGold, function () {
        T.trophiesAll = true
        try {
          if (plp.EE.playersParams && plp.EE.playersParams[0]) plp.EE.playersParams[0].Trophies = 999999
        } catch (e) {}
        showPanelToast('TROFEOS: 999,999')
      }),
    )
    ui.panel.addChild(
      makeToggle(startY + gap * 7 + 24, '8 · TRONERA LIBRE (TOCA UNA BOLA)', 'potMode', function (v) {
        T.potMode = v
      }),
    )

    var footer = mkText(0, PANEL_H / 2 - 44, 'TROLL MODE  ·  SOLO CONTRA LA IA', 16, '#ffe3b8', { stroke: '#2a1205', strokeThickness: 4 })
    footer.anchor.set(0.5)
    ui.panel.addChild(footer)
    ui.panel.visible = false

    ui.panelToast = mkText(0, PANEL_H / 2 - 178, '', 24, '#ffe667', { stroke: '#3a1a00', strokeThickness: 6 })
    ui.panelToast.anchor.set(0.5)
    ui.panelToast.visible = false
    ui.panel.addChild(ui.panelToast)

    // default slider visuals
    setSliderValue(ui.sliders.pockets, 1)
    ui.sliders.pockets.value = 1
    setSliderVisual(ui.sliders.pockets)
    ui.sliders.speed.value = 1
    setSliderVisual(ui.sliders.speed)

    ui.potHint = mkText(600, 60, 'MODO TRONERA: TOCA LA BOLA QUE QUIERAS METER', 24, '#b6ff3b', {
      stroke: '#160530',
      strokeThickness: 7,
    })
    ui.potHint.anchor.set(0.5)
    ui.potHint.visible = false

    built = true
  }

  var toastTimer = null
  function showPanelToast(text) {
    if (!ui.panelToast) return
    ui.panelToast.setText(text)
    ui.panelToast.visible = true
    ui.panelToast.alpha = 1
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () {
      if (ui.panelToast) ui.panelToast.visible = false
    }, 2200)
  }

  function setPanelVisible(show) {
    if (!ui.panel) return
    ui.panel.visible = show
    ui.backdrop.visible = show
    setInputTree(ui.panel, show)
    ui.backdrop.inputEnabled = show
    if (show && game.world.bringToTop) {
      try {
        game.world.bringToTop(ui.backdrop)
        game.world.bringToTop(ui.panel)
      } catch (e) {}
    }
  }

  /* ------------------------------------------------------------------ *
   * Cheat: auto invincible (auto play + sabotaged rival AI)
   * ------------------------------------------------------------------ */
  function applyAutoInvincible() {
    try {
      if (!plp || !plp.EE) return
      plp.EE.autoPlaying = T.autoInvincible === true
    } catch (error) {}
  }

  function ensureAiHook() {
    var EE = plp.EE
    var ai = EE && EE.ai
    if (!ai || ai.__plpTroll) return
    try {
      var origShoot = ai.Shoot
      if (typeof origShoot !== 'function') return
      ai.__plpTroll = true
      ai.Shoot = function (MS, MW) {
        var rivalTurn = false
        try {
          rivalTurn = plp.ctrl.getActive() === 1
        } catch (error) {}
        if (T.autoInvincible && rivalTurn) {
          var saved = this.CalculateDistance
          try {
            this.CalculateDistance = function () {
              return 0.3
            }
            return origShoot.call(this, MS, MW)
          } finally {
            this.CalculateDistance = saved
          }
        }
        return origShoot.apply(this, arguments)
      }
    } catch (error) {}
  }

  /* ------------------------------------------------------------------ *
   * Cheat: pocket size
   * ------------------------------------------------------------------ */
  var holeBase = null
  var holeBaseRef = null
  var socketGroup = null

  function captureHoleBase(holes) {
    holeBaseRef = holes
    holeBase = holes.map(function (h) {
      return { low: h.lowSpeedFallDist, high: h.higherSpeedFallDist }
    })
  }

  function buildSocketCanvas() {
    var S = 220
    var c = document.createElement('canvas')
    c.width = S
    c.height = S
    var x = c.getContext('2d')
    var cx = S / 2
    var cy = S / 2
    // soft shadow around the casting
    var sh = x.createRadialGradient(cx, cy, 70, cx, cy, 108)
    sh.addColorStop(0, 'rgba(0,0,0,0.55)')
    sh.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = sh
    x.beginPath()
    x.arc(cx, cy, 108, 0, Math.PI * 2)
    x.fill()
    // cast metal rim
    var rim = x.createRadialGradient(cx - 22, cy - 26, 10, cx, cy, 92)
    rim.addColorStop(0, '#f5f7fc')
    rim.addColorStop(0.35, '#c6ccdb')
    rim.addColorStop(0.72, '#808799')
    rim.addColorStop(1, '#3c4150')
    x.fillStyle = rim
    x.beginPath()
    x.arc(cx, cy, 90, 0, Math.PI * 2)
    x.fill()
    x.lineWidth = 6
    x.strokeStyle = '#121419'
    x.stroke()
    // recessed lip
    x.beginPath()
    x.arc(cx, cy, 75, 0, Math.PI * 2)
    x.fillStyle = '#23262e'
    x.fill()
    // dark pocket hole
    var hole = x.createRadialGradient(cx - 12, cy - 14, 6, cx + 6, cy + 8, 72)
    hole.addColorStop(0, '#2b2118')
    hole.addColorStop(0.35, '#0d0906')
    hole.addColorStop(1, '#000000')
    x.fillStyle = hole
    x.beginPath()
    x.arc(cx, cy, 68, 0, Math.PI * 2)
    x.fill()
    x.lineWidth = 5
    x.strokeStyle = 'rgba(214,218,228,0.38)'
    x.beginPath()
    x.arc(cx, cy, 68, 0, Math.PI * 2)
    x.stroke()
    // glossy arc on the rim
    x.lineWidth = 7
    x.strokeStyle = 'rgba(255,255,255,0.55)'
    x.beginPath()
    x.arc(cx, cy, 82, Math.PI * 1.08, Math.PI * 1.62)
    x.stroke()
    return c
  }

  function dropSocketOverlay() {
    if (!socketGroup) return
    try {
      socketGroup.destroy()
    } catch (error) {}
    socketGroup = null
  }

  function updateSocketOverlay() {
    try {
      var ER = plp && plp.ER
      var sg = ER && ER.screenGame
      var ct = sg && sg.container_Table
      var holes = plp && plp.EE && plp.EE.holesPositions
      var show = T.pocketK > 1.05
      if (!show || !ct || !holes || !holes.length) {
        dropSocketOverlay()
        return
      }
      if (!game.cache.checkImageKey(TEX.socket)) {
        game.cache.addImage(TEX.socket, '', buildSocketCanvas())
      }
      var needsNew =
        !socketGroup ||
        socketGroup.exists === false ||
        socketGroup.__plpCt !== ct ||
        !socketGroup.children ||
        socketGroup.children.length !== holes.length
      if (needsNew) {
        dropSocketOverlay()
        socketGroup = game.add.group()
        socketGroup.__plpCt = ct
        for (var i = 0; i < holes.length; i++) {
          var img = game.add.image(holes[i].x, holes[i].y, TEX.socket)
          img.anchor.set(0.5, 0.5)
          img.__plpHole = holes[i]
          socketGroup.addChild(img)
        }
        var ballsIdx = ct.children ? ct.children.indexOf(sg.tableBallsGroup) : -1
        if (ballsIdx >= 0 && ct.addChildAt) ct.addChildAt(socketGroup, ballsIdx)
        else ct.addChild(socketGroup)
      }
      var k = Math.max(0.5, Math.min(4, T.pocketK))
      var sc = 0.44 * k
      for (var j = 0; j < socketGroup.children.length; j++) {
        var s = socketGroup.children[j]
        var h = s.__plpHole
        if (h) {
          s.x = h.x
          s.y = h.y
        }
        s.scale.set(sc, sc)
        s.visible = true
      }
      socketGroup.visible = true
    } catch (error) {}
  }

  function applyPocketSize() {
    try {
      var holes = plp && plp.EE && plp.EE.holesPositions
      if (!holes || !holes.length) {
        dropSocketOverlay()
        return
      }
      if (holeBaseRef !== holes || !holeBase || holeBase.length !== holes.length) captureHoleBase(holes)
      for (var i = 0; i < holes.length; i++) {
        var b = holeBase[i]
        if (!b) continue
        holes[i].lowSpeedFallDist = b.low * T.pocketK
        holes[i].higherSpeedFallDist = b.high * T.pocketK
      }
      updateSocketOverlay()
    } catch (error) {}
  }

  function ensurePocketCheat() {
    try {
      var holes = plp && plp.EE && plp.EE.holesPositions
      if (!holes || !holes.length) return
      if (holeBaseRef !== holes || !holeBase || holeBase.length !== holes.length) {
        captureHoleBase(holes)
        if (Math.abs(T.pocketK - 1) > 0.001) applyPocketSize()
        else updateSocketOverlay()
        return
      }
      if (Math.abs(T.pocketK - 1) > 0.001) {
        var b = holeBase[0]
        if (!b || Math.abs(holes[0].lowSpeedFallDist - b.low * T.pocketK) > 0.4) applyPocketSize()
        else updateSocketOverlay()
      } else {
        updateSocketOverlay()
      }
    } catch (error) {}
  }

  /* ------------------------------------------------------------------ *
   * Cheat: game speed (wraps EE.ballsUpdate)
   * ------------------------------------------------------------------ */
  var speedHooked = false
  var speedAcc = 0
  function ensureSpeedHook() {
    if (speedHooked) return
    var EE = plp.EE
    if (!EE || typeof EE.ballsUpdate !== 'function') return
    speedHooked = true
    var orig = EE.ballsUpdate
    EE.ballsUpdate = function () {
      if (Math.abs(T.speed - 1) < 0.001) {
        speedAcc = 0
        return orig.apply(this, arguments)
      }
      speedAcc += T.speed
      var n = Math.floor(speedAcc)
      speedAcc -= n
      for (var i = 0; i < n; i++) orig.apply(this, arguments)
    }
  }

  /* ------------------------------------------------------------------ *
   * Cheat: magnetic pockets
   * ------------------------------------------------------------------ */
  function applyMagnets() {
    try {
      var EE = plp.EE
      var holes = EE.holesPositions
      var list = EE.allBallsList
      if (!holes || !list) return
      var RADIUS = 170
      var PULL = 0.5
      for (var i = 0; i < list.length; i++) {
        var b = list[i]
        if (!b || b.alive === false || b.fallAnimRunning === true) continue
        var v = b.veloc_vector
        if (!v) continue
        var sp = Math.sqrt(v.x * v.x + v.y * v.y)
        if (sp < 0.25) continue
        for (var j = 0; j < holes.length; j++) {
          var h = holes[j]
          var dx = h.x - b.x
          var dy = h.y - b.y
          var d = Math.sqrt(dx * dx + dy * dy)
          if (d > RADIUS || d < 1) continue
          var pull = PULL * (1 - d / RADIUS) + 0.15
          v.x += (dx / d) * pull
          v.y += (dy / d) * pull
        }
      }
    } catch (error) {}
  }

  /* ------------------------------------------------------------------ *
   * Cheat: tap a ball to pocket it (keeps the turn)
   * ------------------------------------------------------------------ */
  var potBusy = false
  function ballRadius() {
    try {
      var EE = plp.EE
      var bounds = EE.tableBoundsPoints
      var span = (bounds && bounds.right ? bounds.right.x1 : 1022.2) - (bounds && bounds.left ? bounds.left.x1 : 122)
      var level = EE.currentLevel || {}
      var prof = level.CFGProfile || {}
      var diameterUnits = Number(prof.ballDiameter) || 5.7
      var tableWidthUnits = Number(prof.tableWidth) || 150
      var pxPerUnit = span / tableWidthUnits
      var r = (diameterUnits * pxPerUnit) / 2
      if (!isFinite(r) || r <= 0 || r > 80) r = 17.1
      return r
    } catch (error) {
      return 17.1
    }
  }

  function tryPotAt(wx, wy) {
    try {
      var EE = plp.EE
      if (potBusy) return false
      if (plp.ctrl.getActive() !== 0) return false
      var st = plp.ctrl.getState()
      if (!(st === 1 || st === 2 || st === 5)) return false
      if (EE.ballsMoving && EE.ballsMoving()) return false
      var r = ballRadius()
      var list = EE.allBallsList || []
      var target = null
      for (var i = 0; i < list.length; i++) {
        var b = list[i]
        if (!b || b === EE.whiteBall || b.alive === false || b.fallAnimRunning === true) continue
        var dx = wx - b.x
        var dy = wy - b.y
        if (dx * dx + dy * dy <= Math.pow(Math.max(r * 1.9, 30), 2)) {
          if (!target || (dx * dx + dy * dy) < target.__d) {
            target = b
            target.__d = dx * dx + dy * dy
          }
        }
      }
      if (!target) return false
      potBall(target)
      return true
    } catch (error) {
      return false
    }
  }

  function potBall(ball) {
    var EE = plp.EE
    var holes = EE.holesPositions || []
    if (!holes.length) return
    var best = holes[0]
    var bestD = Infinity
    for (var i = 0; i < holes.length; i++) {
      var dx = holes[i].x - ball.x
      var dy = holes[i].y - ball.y
      var d = dx * dx + dy * dy
      if (d < bestD) {
        bestD = d
        best = holes[i]
      }
    }
    potBusy = true
    try {
      var t = game.add.tween(ball)
      t.to({ x: best.x, y: best.y }, 320, Phaser.Easing.Quadratic.In, true)
      t.onComplete.add(function () {
        try {
          ball.isMoving = false
          ball.alive = false
          ball.visible = false
          ball.renderable = false
          if (ball.veloc_vector) {
            ball.veloc_vector.x = 0
            ball.veloc_vector.y = 0
          }
          if (Array.isArray(EE.fallenBalls) && EE.fallenBalls.indexOf(ball.ballID) < 0) EE.fallenBalls.push(ball.ballID)
          var pp = EE.playersParams && EE.playersParams[0]
          if (pp) {
            if (!Array.isArray(pp.collectedBalls)) pp.collectedBalls = []
            if (pp.collectedBalls.indexOf(ball.ballID) < 0) pp.collectedBalls.push(ball.ballID)
            pp.Score = (Number(pp.Score) || 0) + 100
            var sg = plp.ER.screenGame
            if (sg) {
              try { sg.pointP1.setText(pp.Score.toLocaleString()) } catch (e) {}
              try { sg.titelPocketsTotalP1.setText(String(pp.collectedBalls.length)) } catch (e) {}
              try { sg.mob_pocketsTotalP1 && sg.mob_pocketsTotalP1.setText(String(pp.collectedBalls.length)) } catch (e) {}
            }
          }
          try { plp.E6.playSound('clck') } catch (e) {}
        } catch (error) {}
        potBusy = false
      })
    } catch (error) {
      potBusy = false
    }
  }

  /* ------------------------------------------------------------------ *
   * Cheat: ultra predictive aim overlay
   * ------------------------------------------------------------------ */
  function tableRect() {
    var EE = plp.EE
    var b = EE.tableBoundsPoints || {}
    var xmin = b.left ? b.left.x1 : 122
    var xmax = b.right ? b.right.x1 : 1022.2
    var ymin = b.top1 ? b.top1.y1 : 120
    var ymax = b.bottom1 ? b.bottom1.y1 : 571
    return { xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax }
  }

  function castRay(px, py, dx, dy, R, balls, radius) {
    // returns { type:'ball'|'wall', t, ball }
    var bestT = Infinity
    var bestBall = null
    var rect = R
    var lox = rect.xmin + radius
    var hix = rect.xmax - radius
    var loy = rect.ymin + radius
    var hiy = rect.ymax - radius
    if (dx > 1e-6) bestT = Math.min(bestT, (hix - px) / dx)
    else if (dx < -1e-6) bestT = Math.min(bestT, (lox - px) / dx)
    if (dy > 1e-6) bestT = Math.min(bestT, (hiy - py) / dy)
    else if (dy < -1e-6) bestT = Math.min(bestT, (loy - py) / dy)
    if (bestT < 0) bestT = Infinity
    var min2 = 2 * radius
    var r2 = min2 * min2
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i]
      var ox = px - b.x
      var oy = py - b.y
      var c = ox * ox + oy * oy - r2
      if (c <= 0) continue
      var bb = 2 * (dx * ox + dy * oy)
      var disc = bb * bb - 4 * c
      if (disc < 0) continue
      var sq = Math.sqrt(disc)
      var t1 = (-bb - sq) / 2
      if (t1 > 0.5 && t1 < bestT) {
        bestT = t1
        bestBall = b
      }
    }
    return { t: bestT, ball: bestBall }
  }

  function dashed(g, x1, y1, x2, y2, dash, gap, width, color, alpha) {
    var dx = x2 - x1
    var dy = y2 - y1
    var len = Math.sqrt(dx * dx + dy * dy)
    if (len < 1) return
    var ux = dx / len
    var uy = dy / len
    g.lineStyle(width + 6, color, 0.16 * (alpha || 1))
    g.moveTo(x1, y1)
    g.lineTo(x2, y2)
    g.lineStyle(width, color, alpha === undefined ? 1 : alpha)
    var pos = 0
    while (pos < len) {
      var e = Math.min(pos + dash, len)
      g.moveTo(x1 + ux * pos, y1 + uy * pos)
      g.lineTo(x1 + ux * e, y1 + uy * e)
      pos += dash + gap
    }
  }

  function circleStroke(g, cx, cy, r, color, alpha) {
    g.lineStyle(4, color, alpha)
    g.drawCircle(cx, cy, r)
  }

  function circleFill(g, cx, cy, r, color, alpha) {
    g.beginFill(color, alpha)
    g.drawCircle(cx, cy, r)
    g.endFill()
  }

  function tableOrigin() {
    try {
      var EE = plp.EE
      var tp = (EE.tableGroup && EE.tableGroup.worldPosition) || (EE.container_Balls && EE.container_Balls.worldPosition)
      if (tp) return { x: tp.x, y: tp.y }
    } catch (error) {}
    return { x: 32, y: 160 }
  }

  function drawAimOverlay(now) {
    var g = ui.overlay
    g.clear()
    T._segs = -1
    T._why = ''
    if (!T.aimUltra) {
      T._why = 'off'
      return
    }
    var EE = plp.EE
    if (!EE || !EE.whiteBall || !EE.gameStick) return
    if (plp.ctrl.getActive() !== 0) {
      T._why = 'not active'
      return
    }
    var st = plp.ctrl.getState()
    if (!(st === 1 || st === 2 || st === 5)) {
      T._why = 'state ' + st
      return
    }
    if (EE.ballsMoving && EE.ballsMoving()) {
      T._why = 'moving'
      return
    }
    var cb = EE.whiteBall
    if (!cb || cb.alive === false) {
      T._why = 'cb dead'
      return
    }
    // engine coordinates (balls, holes, bounds) live in tableGroup local space
    var origin = tableOrigin()
    g.x = origin.x
    g.y = origin.y
    var radius = ballRadius()
    var angle = EE.gameStick.rotationShot
    if (typeof angle !== 'number' || !isFinite(angle)) angle = 0
    var dx = Math.cos(angle)
    var dy = Math.sin(angle)
    var rect = tableRect()
    var balls = (EE.allBallsList || []).filter(function (b) {
      return b && b !== cb && b !== EE.whiteBall && b.alive !== false && b.fallAnimRunning !== true
    })

    var px = cb.x
    var py = cb.y
    var vx = dx
    var vy = dy
    var total = 0
    var hitBall = null
    var hitPos = null
    var MAXLEN = 2400
    var bounces = 0
    var segments = []
    while (total < MAXLEN && bounces < 3) {
      var res = castRay(px, py, vx, vy, rect, balls, radius)
      var t = res.t
      if (!isFinite(t)) break
      var ex = px + vx * t
      var ey = py + vy * t
      segments.push([px, py, ex, ey])
      total += t
      if (res.ball) {
        hitBall = res.ball
        hitPos = { x: ex, y: ey }
        break
      }
      // reflect on wall
      if (ex <= rect.xmin + radius + 0.01 || ex >= rect.xmax - radius - 0.01) vx = -vx
      if (ey <= rect.ymin + radius + 0.01 || ey >= rect.ymax - radius - 0.01) vy = -vy
      px = ex
      py = ey
      bounces++
    }

    T._segs = segments.length
    T._hit = hitBall ? hitBall.ballID : -1
    // main cue line (long, cyan)
    for (var i = 0; i < segments.length; i++) {
      var s = segments[i]
      dashed(g, s[0], s[1], s[2], s[3], 26, 12, 4, 0x35e8ff, 0.95)
    }

    if (hitBall && hitPos) {
      // shock ball: pulsing rings at impact point
      var pulse = 0.5 + 0.5 * Math.sin(now / 180)
      var pulse2 = 0.5 + 0.5 * Math.sin(now / 180 + Math.PI)
      circleFill(g, hitPos.x, hitPos.y, radius, 0xbff9ff, 0.22 + 0.2 * pulse)
      circleStroke(g, hitPos.x, hitPos.y, radius, 0xffffff, 0.95)
      circleStroke(g, hitPos.x, hitPos.y, radius * (1.25 + 0.45 * pulse), 0x35e8ff, 0.85 - 0.55 * pulse)
      circleStroke(g, hitPos.x, hitPos.y, radius * (1.7 + 0.7 * pulse2), 0xb6ff3b, 0.7 - 0.5 * pulse2)
      g.lineStyle(3, 0xffffff, 0.9)
      g.moveTo(hitPos.x - radius * 0.6, hitPos.y)
      g.lineTo(hitPos.x + radius * 0.6, hitPos.y)
      g.moveTo(hitPos.x, hitPos.y - radius * 0.6)
      g.lineTo(hitPos.x, hitPos.y + radius * 0.6)

      // target ball predicted path (yellow) up to 2 cushions
      var nx = hitBall.x - hitPos.x
      var ny = hitBall.y - hitPos.y
      var nl = Math.sqrt(nx * nx + ny * ny) || 1
      nx /= nl
      ny /= nl
      var tpx = hitBall.x
      var tpy = hitBall.y
      var tvx = nx
      var tvy = ny
      var tlen = 0
      var tb = 0
      while (tlen < 1500 && tb < 2) {
        var r2 = castRay(tpx, tpy, tvx, tvy, rect, [], radius)
        var tt = r2.t
        if (!isFinite(tt)) break
        var tex = tpx + tvx * tt
        var tey = tpy + tvy * tt
        dashed(g, tpx, tpy, tex, tey, 20, 12, 4, 0xffe14a, 0.95)
        if (tex <= rect.xmin + radius + 0.01 || tex >= rect.xmax - radius - 0.01) tvx = -tvx
        if (tey <= rect.ymin + radius + 0.01 || tey >= rect.ymax - radius - 0.01) tvy = -tvy
        tpx = tex
        tpy = tey
        tlen += tt
        tb++
      }
      circleStroke(g, hitBall.x, hitBall.y, radius * (1.15 + 0.15 * pulse), 0xffe14a, 0.9)

      // cue ball deflection (magenta)
      var dot = vx * nx + vy * ny
      var dvx = vx - nx * dot
      var dvy = vy - ny * dot
      var dl = Math.sqrt(dvx * dvx + dvy * dvy)
      if (dl > 0.05) {
        dvx /= dl
        dvy /= dl
        var r3 = castRay(hitPos.x, hitPos.y, dvx, dvy, rect, [], radius)
        var dtt = Math.min(isFinite(r3.t) ? r3.t : 260, 420)
        dashed(g, hitPos.x, hitPos.y, hitPos.x + dvx * dtt, hitPos.y + dvy * dtt, 14, 12, 3, 0xff5ad1, 0.9)
      }
    } else {
      // end marker ring when no ball in sight
      var last = segments[segments.length - 1]
      if (last) {
        var pulse3 = 0.5 + 0.5 * Math.sin(now / 200)
        circleStroke(g, last[2], last[3], radius * (1 + 0.5 * pulse3), 0x35e8ff, 0.8 - 0.5 * pulse3)
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * Main tick
   * ------------------------------------------------------------------ */
  var prevPointerDown = false
  var draggingSlider = null
  var stateRef = null

  function resetUI() {
    var names = ['hud', 'backdrop', 'panel', 'overlay', 'potHint', 'panelToast']
    for (var i = 0; i < names.length; i++) {
      var o = ui[names[i]]
      try {
        if (o && o.destroy) o.destroy()
      } catch (error) {}
    }
    ui = {
      hud: null,
      hudBtn: null,
      hudTxt: null,
      panel: null,
      panelBg: null,
      toggles: {},
      sliders: {},
      buttons: {},
      backdrop: null,
      overlay: null,
      potHint: null,
      panelToast: null,
    }
    built = false
    draggingSlider = null
    prevPointerDown = false
    dropSocketOverlay()
    holeBase = null
    holeBaseRef = null
  }

  function pointerOnOurUI(px, py) {
    if (ui.panel.visible) {
      if (
        px > PANEL_CX - PANEL_W / 2 - 20 &&
        px < PANEL_CX + PANEL_W / 2 + 20 &&
        py > PANEL_CY - PANEL_H / 2 - 20 &&
        py < PANEL_CY + PANEL_H / 2 + 20
      )
        return true
    }
    if (ui.hud.visible) {
      var dx = px - ui.hud.x
      var dy = py - ui.hud.y
      if (dx * dx + dy * dy < 42 * 42) return true
    }
    return false
  }

  function handleSliders(pointer, justDown) {
    if (!ui.panel.visible) return
    var wx = pointer.worldX
    var wy = pointer.worldY
    if (justDown) {
      for (var key in ui.sliders) {
        var s = ui.sliders[key]
        var sx = PANEL_CX + s.worldX
        var sy = PANEL_CY + s.worldY
        if (Math.abs(wx - sx) <= s.halfW + 16 && Math.abs(wy - sy) <= 26) {
          draggingSlider = s
          break
        }
      }
    }
    if (draggingSlider) {
      if (!pointer.isDown) {
        draggingSlider = null
        return
      }
      var s2 = draggingSlider
      var sx2 = PANEL_CX + s2.worldX
      var t = (pointer.worldX - (sx2 - s2.halfW)) / (s2.halfW * 2)
      t = Math.max(0, Math.min(1, t))
      setSliderValue(s2, s2.min + t * (s2.max - s2.min))
    }
  }

  var lastMaskScan = 0
  function sanitizeBrokenMasks(now) {
    if (now - lastMaskScan < 600) return
    lastMaskScan = now
    try {
      var walk = function (node, depth) {
        if (!node || depth > 12) return
        try {
          if (node._mask && node.exists !== false) {
            var m = node._mask
            if (!m.worldTransform || m.exists === false) {
              try {
                node._mask = null
              } catch (e) {}
              try {
                node.visible = false
              } catch (e) {}
            }
          }
        } catch (e) {}
        var ch = node.children
        if (ch && ch.length) {
          for (var i = 0; i < ch.length; i++) walk(ch[i], depth + 1)
        }
      }
      walk(game.world, 0)
    } catch (e) {}
  }

  function tick(now) {
    requestAnimationFrame(tick)
    try {
      plp = window.__PLP
      if (!plp || !plp.game || !plp.ctrl) return
      game = plp.game
      Phaser = plp.Phaser
      sanitizeBrokenMasks(now)
      var curState = null
      try {
        curState = game.state.getCurrentState()
      } catch (error) {}
      if (stateRef && curState && curState !== stateRef) resetUI()
      stateRef = curState || stateRef
      if (!built) {
        if (!game || !Phaser || !game.cache || typeof game.add !== 'object') return
        buildUI()
      }
      if (!game) game = plp.game
      var ER = plp.ER
      var EE = plp.EE
      if (!ER || !EE || !ER.screenGame) return
      var sg = ER.screenGame
      var phase = plp.ctrl.getPhase()
      var finalOpen = !!(sg.container_Final && sg.container_Final.visible)
      var inGame = phase === 2 && sg.screenGroup && sg.screenGroup.visible && !finalOpen

      // HUD button visibility
      if (ui.hud.visible !== inGame) {
        ui.hud.visible = inGame
        ui.hudBtn.inputEnabled = inGame
      }
      if (inGame) {
        var hp = 1 + 0.05 * Math.sin(now / 260)
        ui.hudBtn.scale.set(0.46 * hp)
      }
      if (!inGame && ui.panel.visible) setPanelVisible(false)

      if (built) {
        ensureAiHook()
        ensureSpeedHook()
        if (T.autoInvincible && EE.autoPlaying !== true) EE.autoPlaying = true
      }

      // toggle visuals
      if (ui.panel) {
        for (var k in ui.toggles) {
          var c = ui.toggles[k]
          if (c.value !== T[k]) {
            c.value = T[k]
            syncToggle(c, k)
          }
        }
      }

      // pointer handling (sliders + pot mode)
      var pointer = game.input.activePointer
      var justDown = !!(pointer && pointer.isDown && !prevPointerDown)
      handleSliders(pointer, justDown)
      if (justDown && T.potMode && inGame && pointer && !draggingSlider) {
        var wx = pointer.worldX
        var wy = pointer.worldY
        if (!pointerOnOurUI(wx, wy)) {
          var to = tableOrigin()
          tryPotAt(wx - to.x, wy - to.y)
        }
      }
      if (pointer) prevPointerDown = !!pointer.isDown

      // pot mode hint
      if (ui.potHint) {
        var hintOn = inGame && T.potMode
        if (ui.potHint.visible !== hintOn) ui.potHint.visible = hintOn
        else if (hintOn) ui.potHint.alpha = 0.75 + 0.25 * Math.sin(now / 280)
      }

      // pocket size (re-applied on every new rack / level)
      if (inGame && (Math.abs(T.pocketK - 1) > 0.001 || socketGroup)) ensurePocketCheat()

      // magnets
      if (T.magnet && inGame) applyMagnets()

      // aim overlay
      if (built) drawAimOverlay(now)

      // trophies
      if (T.trophiesAll) {
        try {
          if (EE.playersParams && EE.playersParams[0]) EE.playersParams[0].Trophies = 999999
          if (finalOpen) {
            if (sg.fms_trophiesP1) sg.fms_trophiesP1.setText('999,999')
            if (sg.fms_trophiesP2) sg.fms_trophiesP2.setText('0')
          }
        } catch (e) {}
      }
      window.__PLP_TROLL = T
    } catch (error) {
      try {
        window.__PLP_TROLL_ERR = String((error && error.stack) || error)
      } catch (e) {}
    }
  }

  requestAnimationFrame(tick)
})()
