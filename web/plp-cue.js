(function () {
  'use strict'

  var CUE_ID = 'cue_emilOwells'
  var EQUIP_FLAG = 'plp_emil_equipped'
  var CUE_SKIN = 'emilOwells'
  var CUE_KEY = 'plp_cue_emilOwells'

  var plp = null
  var game = null
  var Phaser = null
  var inited = false
  var registered = false
  var product = null

  /* ------------------------------------------------------------------ *
   * Cue texture: macabre "Emil Owell's" (ebony + bone + blood + necro green)
   * ------------------------------------------------------------------ */
  function buildCueCanvas() {
    var W = 92
    var H = 575
    var c = document.createElement('canvas')
    c.width = W
    c.height = H
    var x = c.getContext('2d')
    var cx = W / 2

    // shaft silhouette (butt at top y=0, tip at bottom y=H)
    x.beginPath()
    x.moveTo(cx - 22, 0)
    x.lineTo(cx + 22, 0)
    x.lineTo(cx + 13, 330)
    x.lineTo(cx + 6, 548)
    x.lineTo(cx + 3, H - 3)
    x.lineTo(cx - 3, H - 3)
    x.lineTo(cx - 6, 548)
    x.lineTo(cx - 13, 330)
    x.lineTo(cx - 22, 0)
    x.closePath()
    var sg = x.createLinearGradient(cx - 22, 0, cx + 22, 0)
    sg.addColorStop(0, '#08040d')
    sg.addColorStop(0.3, '#2a1433')
    sg.addColorStop(0.5, '#4d2a5e')
    sg.addColorStop(0.72, '#1a0d24')
    sg.addColorStop(1, '#05020a')
    x.fillStyle = sg
    x.fill()
    x.lineWidth = 2
    x.strokeStyle = '#000000'
    x.stroke()

    // bone-white shaft section toward the tip
    x.save()
    x.beginPath()
    x.moveTo(cx - 22, 0)
    x.lineTo(cx + 22, 0)
    x.lineTo(cx + 13, 330)
    x.lineTo(cx + 6, 548)
    x.lineTo(cx + 3, H - 3)
    x.lineTo(cx - 3, H - 3)
    x.lineTo(cx - 6, 548)
    x.lineTo(cx - 13, 330)
    x.lineTo(cx - 22, 0)
    x.closePath()
    x.clip()
    var bg = x.createLinearGradient(0, 360, 0, 560)
    bg.addColorStop(0, 'rgba(230,223,200,0)')
    bg.addColorStop(0.25, 'rgba(230,223,200,0.95)')
    bg.addColorStop(0.85, '#cfc4a4')
    bg.addColorStop(1, '#8f8468')
    x.fillStyle = bg
    x.fillRect(0, 360, W, 215)
    // blood tip
    var tg = x.createLinearGradient(0, 548, 0, H)
    tg.addColorStop(0, '#c1122b')
    tg.addColorStop(1, '#ff4d6d')
    x.fillStyle = tg
    x.fillRect(0, 548, W, 30)
    x.restore()

    // crimson wrappings / grip bands (butt)
    function band(y, hh, color, alpha) {
      x.save()
      x.globalAlpha = alpha || 1
      x.fillStyle = color
      x.beginPath()
      x.moveTo(cx - 23, y)
      x.lineTo(cx + 23, y)
      x.lineTo(cx + 22, y + hh)
      x.lineTo(cx - 22, y + hh)
      x.closePath()
      x.fill()
      x.restore()
    }
    band(120, 12, '#7a0a1c', 0.95)
    band(136, 5, '#d4162f', 0.95)
    band(150, 4, '#3a0610', 0.9)
    band(166, 10, '#8c0f22', 0.95)
    band(182, 4, '#ff2d55', 0.9)
    band(196, 12, '#5c0714', 0.95)
    band(214, 5, '#b81027', 0.95)
    // bone inlay stripes
    band(232, 4, '#e6dfc8', 0.9)
    band(242, 3, '#9dff3a', 0.85)
    band(252, 4, '#e6dfc8', 0.9)
    band(300, 3, '#7a2bd6', 0.8)

    // skull emblem near the butt
    x.save()
    x.translate(cx, 72)
    // skull cranium
    x.beginPath()
    x.ellipse(0, -6, 17, 18, 0, 0, Math.PI * 2)
    x.fillStyle = '#e9e2cc'
    x.fill()
    x.strokeStyle = '#221a10'
    x.lineWidth = 2
    x.stroke()
    // jaw
    x.beginPath()
    x.moveTo(-10, 6)
    x.lineTo(10, 6)
    x.lineTo(8, 20)
    x.lineTo(-8, 20)
    x.closePath()
    x.fillStyle = '#d9d0b8'
    x.fill()
    x.stroke()
    // eye sockets (glowing necro green)
    var eg = x.createRadialGradient(0, 0, 1, 0, 0, 16)
    eg.addColorStop(0, 'rgba(157,255,58,0.95)')
    eg.addColorStop(1, 'rgba(157,255,58,0)')
    x.fillStyle = eg
    x.beginPath()
    x.arc(-7, -6, 7, 0, Math.PI * 2)
    x.arc(7, -6, 7, 0, Math.PI * 2)
    x.fill()
    x.fillStyle = '#0a1a05'
    x.beginPath()
    x.ellipse(-7, -6, 4.6, 5.6, 0, 0, Math.PI * 2)
    x.ellipse(7, -6, 4.6, 5.6, 0, 0, Math.PI * 2)
    x.fill()
    x.fillStyle = '#9dff3a'
    x.beginPath()
    x.arc(-7, -6, 1.9, 0, Math.PI * 2)
    x.arc(7, -6, 1.9, 0, Math.PI * 2)
    x.fill()
    // nose
    x.fillStyle = '#2a2015'
    x.beginPath()
    x.moveTo(0, 1)
    x.lineTo(-3.5, 8)
    x.lineTo(3.5, 8)
    x.closePath()
    x.fill()
    // teeth
    x.strokeStyle = '#2a2015'
    x.lineWidth = 1.6
    for (var t = -6; t <= 6; t += 4) {
      x.beginPath()
      x.moveTo(t, 10)
      x.lineTo(t, 19)
      x.stroke()
    }
    x.restore()

    // tiny scythe blade beside the skull
    x.save()
    x.translate(cx - 30, 44)
    x.rotate(-0.5)
    x.beginPath()
    x.moveTo(0, 0)
    x.quadraticCurveTo(-8, 22, 16, 34)
    x.quadraticCurveTo(2, 20, 6, 0)
    x.closePath()
    x.fillStyle = '#cfd6e6'
    x.fill()
    x.strokeStyle = '#1b1220'
    x.lineWidth = 1.5
    x.stroke()
    x.restore()
    x.save()
    x.translate(cx + 30, 44)
    x.scale(-1, 1)
    x.rotate(-0.5)
    x.beginPath()
    x.moveTo(0, 0)
    x.quadraticCurveTo(-8, 22, 16, 34)
    x.quadraticCurveTo(2, 20, 6, 0)
    x.closePath()
    x.fillStyle = '#cfd6e6'
    x.fill()
    x.strokeStyle = '#1b1220'
    x.lineWidth = 1.5
    x.stroke()
    x.restore()

    // glowing runes down the shaft
    x.font = 'bold 13px Tahoma, Arial, sans-serif'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    var runes = ['\u2620', '\u2020', '\u2620', '\u2020', '\u2620']
    for (var i = 0; i < runes.length; i++) {
      var ry = 280 + i * 46
      x.save()
      x.shadowColor = '#9dff3a'
      x.shadowBlur = 8
      x.fillStyle = i % 2 ? '#c1122b' : '#9dff3a'
      x.fillText(runes[i], cx, ry)
      x.restore()
    }

    // blood drips from the grip
    x.fillStyle = 'rgba(193,18,43,0.92)'
    var drips = [
      [cx - 12, 214, 3, 26],
      [cx + 7, 218, 2.4, 18],
      [cx + 15, 216, 2, 12],
      [cx - 4, 228, 2.2, 14],
    ]
    for (var d = 0; d < drips.length; d++) {
      var dr = drips[d]
      x.beginPath()
      x.ellipse(dr[0], dr[1] + dr[3] / 2, dr[2], dr[3] / 2 + 2, 0, 0, Math.PI * 2)
      x.fill()
    }
    // cracks
    x.strokeStyle = 'rgba(255,255,255,0.12)'
    x.lineWidth = 1
    x.beginPath()
    x.moveTo(cx - 9, 0)
    x.lineTo(cx - 4, 118)
    x.lineTo(cx - 8, 150)
    x.moveTo(cx + 8, 30)
    x.lineTo(cx + 4, 108)
    x.stroke()

    // The game's stick sprites anchor at the texture top (tip up) and rack
    // items rest on the bottom edge, so flip the butt-at-top drawing.
    var out = document.createElement('canvas')
    out.width = W
    out.height = H
    var ox = out.getContext('2d')
    ox.translate(0, H)
    ox.scale(1, -1)
    ox.drawImage(c, 0, 0)
    return out
  }

  /* ------------------------------------------------------------------ *
   * Init: textures, Phaser redirects, catalog registration
   * ------------------------------------------------------------------ */
  function patchFactories() {
    if (game.__plpCuePatched) return
    game.__plpCuePatched = true
    try {
      var origImage = game.add.image
      game.add.image = function (x, y, key, frame, group) {
        if (key === 'pak_cues' && (frame === CUE_ID || frame === CUE_SKIN || frame === 'cue_' + CUE_SKIN)) {
          key = CUE_KEY
          frame = undefined
        }
        return origImage.call(this, x, y, key, frame, group)
      }
      var origMake = game.make.image
      game.make.image = function (x, y, key, frame, group) {
        if (key === 'pak_cues' && (frame === CUE_ID || frame === CUE_SKIN || frame === 'cue_' + CUE_SKIN)) {
          key = CUE_KEY
          frame = undefined
        }
        return origMake.call(this, x, y, key, frame, group)
      }
    } catch (error) {}
    try {
      var protos = []
      if (Phaser.Image && Phaser.Image.prototype) protos.push(Phaser.Image.prototype)
      if (Phaser.Sprite && Phaser.Sprite.prototype) protos.push(Phaser.Sprite.prototype)
      for (var i = 0; i < protos.length; i++) {
        var p = protos[i]
        if (!p || p.__plpCueLT || typeof p.loadTexture !== 'function') continue
        p.__plpCueLT = true
        var origLT = p.loadTexture
        p.loadTexture = function (key, frame) {
          if (key === 'pak_cues' && (frame === CUE_ID || frame === CUE_SKIN || frame === 'cue_' + CUE_SKIN)) {
            key = CUE_KEY
            frame = undefined
          }
          return origLT.call(this, key, frame)
        }
      }
    } catch (error) {}
  }

  function initOnce() {
    if (inited) return
    game = plp.game
    Phaser = plp.Phaser
    if (!game || !Phaser || !game.cache) return
    try {
      if (!game.cache.checkImageKey(CUE_KEY)) {
        game.cache.addImage(CUE_KEY, '', buildCueCanvas())
      }
    } catch (error) {}
    patchFactories()
    inited = true
  }

  function registerCue() {
    if (registered) return
    try {
      var EE = plp.EE
      if (!EE || !Array.isArray(EE.CFGProducts) || !EE.ItemsCuesAll) return
      var existing = EE.CFGProducts.filter(function (p) {
        return p && p.productID === CUE_ID
      })[0]
      if (existing) {
        product = existing
      } else {
        product = {
          productID: CUE_ID,
          index: EE.CFGProducts.length,
          group: 'cue',
          enabled: true,
          priority: 0,
          fromRank: 1,
          lifetime: 100,
          CFGDeals: [
            { dealID: 'default', currency: 'GCASH', index: 1, value: 0, enabled: false },
            { dealID: 'recharge', currency: 'GCASH', index: 2, value: 0, enabled: false },
            { dealID: 'sell', currency: 'GCASH', index: 3, value: 0, enabled: false },
          ],
          CFGProfile: { aim: 8, power: 8, spin: 8, skin: 'emilOwells' },
          title: "Emil Owell's",
          macabre: true,
        }
        EE.CFGProducts.push(product)
      }
      EE.ItemsCuesAll[CUE_ID] = product
      try {
        var u = plp.M6 && plp.M6.getUser ? plp.M6.getUser() : null
        if (u) {
          if (!Array.isArray(u.cues)) u.cues = []
          var idx = EE.CFGProducts.indexOf(product)
          if (idx >= 0 && u.cues.indexOf(idx) < 0) u.cues.push(idx)
        }
      } catch (error) {}
      registered = true
    } catch (error) {}
  }

  /* ------------------------------------------------------------------ *
   * Store cue card: dark info + USAR button
   * ------------------------------------------------------------------ */
  var CARD_TAG = '__plpEmilCard'

  function findOldButton(card) {
    for (var i = 0; i < card.children.length; i++) {
      var ch = card.children[i]
      var frame = ch && ch.texture && ch.texture.frame
      var name = frame && frame.name
      if (name === 'btnSellShop' || name === 'btnBuyShop') return ch
    }
    return null
  }

  function findStatsGroup(card) {
    for (var i = 0; i < card.children.length; i++) {
      var ch = card.children[i]
      if (!ch || !ch.children || !ch.children.length) continue
      for (var j = 0; j < ch.children.length; j++) {
        var k = ch.children[j]
        var name = k && k.texture && k.texture.frame && k.texture.frame.name
        if (name === 'totalCue' || name === 'totalCueEmpty') return ch
      }
    }
    return null
  }

  function styleDarkInfo(card) {
    var stats = findStatsGroup(card)
    if (!stats) return
    try {
      // dark panel behind the stats
      var bg = game.add.graphics(0, 0)
      bg.beginFill(0x0d0309, 0.92)
      bg.drawRoundedRect(-16, -14, 132, 88, 10)
      bg.endFill()
      bg.lineStyle(2, 0x8c0f22, 0.9)
      bg.drawRoundedRect(-16, -14, 132, 88, 10)
      stats.addChildAt(bg, 0)
      for (var i = 0; i < stats.children.length; i++) {
        var k = stats.children[i]
        if (!k || !k.texture) continue
        var name = k.texture.frame && k.texture.frame.name
        if (name === 'totalCue') k.tint = 0xff2a4a
        else if (name === 'totalCueEmpty') k.tint = 0x2a0a12
        else if (name === 'iconAimShop' || name === 'iconPowerShop' || name === 'iconSpinShop') k.tint = 0xff6b81
        else if (name === 'iconChargerShop' || name === 'iconCoins') k.visible = false
        else if (typeof k.text === 'string') k.visible = false
      }
    } catch (error) {}
  }

  function showToast(text) {
    try {
      var t = game.add.text(600, 150, text, {
        font: 'Tahoma',
        fontStyle: 'bold',
        fontSize: '28px',
        fill: '#ffe45c',
        stroke: '#3a1a00',
        strokeThickness: 7,
      })
      t.anchor.set(0.5)
      var tw = game.add.tween(t)
      tw.to({ y: 180, alpha: 0 }, 1500, Phaser.Easing.Quadratic.Out, true)
      tw.onComplete.add(function () {
        try {
          if (t && t.exists) t.destroy()
        } catch (e) {}
      })
    } catch (error) {}
  }

  function decorateCueCard(card) {
    if (card[CARD_TAG]) return
    card[CARD_TAG] = true
    try {
      var oldBtn = findOldButton(card)
      if (oldBtn) {
        oldBtn.visible = false
        oldBtn.inputEnabled = false
        try {
          oldBtn.events.onInputUp.removeAll()
        } catch (e) {}
      }
      for (var i = 0; i < card.children.length; i++) {
        var ch = card.children[i]
        if (!ch) continue
        var name = ch.texture && ch.texture.frame && ch.texture.frame.name
        if (name === 'iconCoins' || name === 'iconGolds') ch.visible = false
        if (typeof ch.text === 'string' && /^[0-9.,]+$/.test(String(ch.text).trim())) ch.visible = false
        if (typeof ch.text === 'string' && String(ch.text).indexOf('Emil') >= 0) {
          ch.fill = '#ff3355'
          try {
            ch.setShadow(0, 2, 'rgba(0,0,0,0.8)', 0, true, true)
          } catch (e) {}
        }
      }
      styleDarkInfo(card)

      var sub = game.add.text(0x2e, 12, '\u2620 MALDITO \u00b7 8/8/8 \u2620', {
        font: 'Tahoma',
        fontStyle: 'bold',
        fontSize: '13px',
        fill: '#9dff3a',
      })
      sub.anchor.set(0.5)
      card.addChild(sub)

    } catch (error) {}
  }

  var lastRestore = 0

  function ensureEquipped(now) {
    var ctrl = plp.ctrl
    var EE = plp.EE
    if (!ctrl || !EE) return
    var cur = null
    var want = false
    try {
      cur = ctrl.getCue()
    } catch (e) {}
    try {
      want = localStorage.getItem(EQUIP_FLAG) === '1'
    } catch (e) {}
    if (cur === CUE_ID) {
      try {
        if (!want) localStorage.setItem(EQUIP_FLAG, '1')
      } catch (e) {}
      want = true
    }
    if (want && cur && cur !== CUE_ID) {
      // another cue was equipped in game: respect it
      try {
        localStorage.removeItem(EQUIP_FLAG)
      } catch (e) {}
      want = false
    }
    if (want && cur !== CUE_ID && registered && now - lastRestore > 1200) {
      lastRestore = now
      try {
        ctrl.setCue(CUE_ID)
        cur = CUE_ID
      } catch (e) {}
    }
    if (cur !== CUE_ID) return
    try {
      var gs = EE.gameStick
      var active = 1
      try {
        active = ctrl.getActive()
      } catch (e) {}
      if (active !== 0 || !gs) return
      var stick = gs.sticksParams && gs.sticksParams[0]
      var shadow = gs.stickSP1
      if (stick && stick.exists !== false && stick.key !== CUE_KEY) stick.loadTexture(CUE_KEY)
      if (shadow && shadow.exists !== false && shadow.key !== CUE_KEY) shadow.loadTexture(CUE_KEY)
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ *
   * Tick
   * ------------------------------------------------------------------ */
  function tick(now) {
    requestAnimationFrame(tick)
    try {
      plp = window.__PLP
      if (!plp || !plp.game || !plp.ER) return
      if (!inited) {
        initOnce()
        if (!inited) return
      }
      registerCue()
      ensureEquipped(now)
      var ER = plp.ER
      var store = ER.screenStore
      var storeVisible = !!(store && store.screenGroup && store.screenGroup.visible && store.typeOpen === 'cues')
      if (storeVisible && store.items && store.items.fake) {
        var kids = store.items.fake.children || []
        for (var i = 0; i < kids.length; i++) {
          var card = kids[i]
          if (!card || !card.item || card.item.productID !== CUE_ID) continue
          decorateCueCard(card)
        }
      }
    } catch (error) {}
  }

  requestAnimationFrame(tick)
})()
