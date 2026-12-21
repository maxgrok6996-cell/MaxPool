(function () {
  'use strict'

  var KEY_NORMAL = 'plp_usar_normal'
  var KEY_ACTIVE = 'plp_usar_active'
  var texturesReady = false
  var toast = null

  function makeButtonCanvas(top, bottom, border, shine) {
    var W = 460
    var H = 112
    var canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    var ctx = canvas.getContext('2d')
    var r = 30
    var pad = 8
    ctx.clearRect(0, 0, W, H)
    // soft outer shadow
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.55)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 5
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, r)
    ctx.fillStyle = border
    ctx.fill()
    ctx.restore()
    // body gradient
    var grad = ctx.createLinearGradient(0, pad, 0, H - pad)
    grad.addColorStop(0, top)
    grad.addColorStop(1, bottom)
    roundRect(ctx, pad + 7, pad + 7, W - (pad + 7) * 2, H - (pad + 7) * 2, r - 8)
    ctx.fillStyle = grad
    ctx.fill()
    // glossy top highlight
    ctx.save()
    roundRect(ctx, pad + 7, pad + 7, W - (pad + 7) * 2, H - (pad + 7) * 2, r - 8)
    ctx.clip()
    var gloss = ctx.createLinearGradient(0, pad, 0, H * 0.58)
    gloss.addColorStop(0, shine)
    gloss.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gloss
    ctx.beginPath()
    ctx.ellipse(W / 2, pad + 8, W * 0.44, H * 0.36, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    // rim
    roundRect(ctx, pad + 7, pad + 7, W - (pad + 7) * 2, H - (pad + 7) * 2, r - 8)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.stroke()
    return canvas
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

  function ensureTextures(game) {
    if (texturesReady) return true
    try {
      if (!game.cache.checkImageKey(KEY_NORMAL)) {
        game.cache.addImage(KEY_NORMAL, '', makeButtonCanvas('#ffe45c', '#f08a00', '#5a2a00', 'rgba(255,255,255,0.75)'))
      }
      if (!game.cache.checkImageKey(KEY_ACTIVE)) {
        game.cache.addImage(KEY_ACTIVE, '', makeButtonCanvas('#8dff9c', '#0fae3f', '#0a3d14', 'rgba(255,255,255,0.6)'))
      }
      texturesReady = true
      return true
    } catch (error) {
      return false
    }
  }

  function playClick() {
    try {
      var plp = window.__PLP
      if (plp && plp.E6 && plp.E6.playSound) plp.E6.playSound('clck')
    } catch (error) {}
  }

  function showToast(store, text) {
    try {
      var game = window.__PLP.game
      var Phaser = window.__PLP.Phaser
      if (toast && toast.exists) {
        try { toast.destroy() } catch (e) {}
      }
      toast = game.add.text(0, 0, text, { font: 'Tahoma', fontStyle: 'bold', fontSize: '26px', fill: '#ffe45c', stroke: '#3a1a00', strokeThickness: 6 })
      toast.anchor.set(0.5)
      toast.x = 280
      toast.y = 26
      if (store.container && store.container.addChild) store.container.addChild(toast)
      var t = game.add.tween(toast)
      t.to({ y: 84, alpha: 0 }, 1400, Phaser.Easing.Quadratic.Out, true)
      t.onComplete.add(function () {
        try { if (toast && toast.exists) toast.destroy() } catch (e) {}
        toast = null
      })
    } catch (error) {}
  }

  function findOldButton(card) {
    for (var i = 0; i < card.children.length; i++) {
      var ch = card.children[i]
      var frame = ch && ch.texture && ch.texture.frame
      var name = frame && frame.name
      if (name === 'btnSellShop' || name === 'btnBuyShop') return ch
    }
    return null
  }

  function hideUnusedCardBits(card) {
    for (var i = 0; i < card.children.length; i++) {
      var ch = card.children[i]
      if (!ch || ch.__plpUsar || ch.__plpUsarTxt) continue
      var frame = ch && ch.texture && ch.texture.frame
      var name = frame && frame.name
      if (name === 'iconCoins' || name === 'iconGolds') {
        ch.visible = false
        continue
      }
      if (typeof ch.text === 'string' && /^[0-9.,]+$/.test(String(ch.text).trim())) {
        ch.visible = false
      }
    }
  }

  function renameEmilCloth(card) {
    var item = card && card.item
    if (!item || item.productID !== 'print_pool' || card.__plpEmilRename) return
    card.__plpEmilRename = true
    try {
      item.title = "Emil Owell's"
    } catch (e) {}
    var kids = card.children || []
    for (var i = 0; i < kids.length; i++) {
      var ch = kids[i]
      if (ch && typeof ch.text === 'string' && /^pool$/i.test(String(ch.text).trim())) {
        try {
          ch.setText("EMIL OWELL'S")
          ch.fill = '#ffd04a'
        } catch (e) {}
      }
    }
  }

  function decorateCard(plp, store, card, printsNames) {
    var game = plp.game
    var item = card.item
    if (!item || typeof item.productID !== 'string') return
    renameEmilCloth(card)
    var idx = printsNames.indexOf(item.productID)
    if (idx < 0) return
    if (card.__plpUsar) return

    var oldBtn = findOldButton(card)
    if (oldBtn) {
      oldBtn.visible = false
      oldBtn.inputEnabled = false
      try { oldBtn.events.onInputUp.removeAll() } catch (e) {}
    }
    hideUnusedCardBits(card)

    var btn = game.add.image(0x30, 0xfb, KEY_NORMAL)
    btn.anchor.set(0.5)
    btn.scale.set(0.47)
    btn.inputEnabled = true
    btn.alpha = 1

    var label = game.add.text(0x30, 0xf9, 'USAR', {
      font: 'Tahoma',
      fontStyle: 'bold',
      fontSize: '27px',
      fill: '#3a1d00',
    })
    label.anchor.set(0.5)
    label.setShadow(0, 2, 'rgba(255,255,255,0.45)', 0, false, true)

    card.addChild(btn)
    card.addChild(label)
    btn.__plpUsar = true
    label.__plpUsarTxt = true
    card.__plpUsar = btn
    card.__plpUsarTxt = label

    var press = function () {
      var cur = plp.ctrl && plp.ctrl.getPrint ? plp.ctrl.getPrint() : -1
      if (cur === idx) {
        playClick()
        return
      }
      playClick()
      try {
        plp.ctrl.setPrint(idx)
      } catch (error) {}
      showToast(store, 'MANTEL EQUIPADO')
    }

    btn.events.onInputOver.add(function () {
      btn.scale.set(0.5)
    })
    btn.events.onInputOut.add(function () {
      btn.scale.set(0.47)
    })
    btn.events.onInputUp.add(press)
    label.inputEnabled = true
    label.events.onInputUp.add(press)
    buttons.push({ btn: btn, label: label })
  }

  function refreshCard(card, cur) {
    if (!card.__plpUsar) return
    var idx = card.__plpUsar.__idx
    if (typeof idx !== 'number') {
      idx = card.__plpUsarIndex
    }
    var active = idx === cur
    if (card.__plpUsarActive === active) return
    card.__plpUsarActive = active
    try {
      card.__plpUsar.loadTexture(active ? KEY_ACTIVE : KEY_NORMAL)
      card.__plpUsarTxt.setText(active ? 'EN USO' : 'USAR')
      card.__plpUsarTxt.fill = active ? '#07300f' : '#3a1d00'
      card.__plpUsarTxt.setShadow(0, 2, active ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.45)', 0, false, true)
    } catch (error) {}
  }

  var buttons = []

  function syncButtons(enabled) {
    for (var i = buttons.length - 1; i >= 0; i--) {
      var b = buttons[i]
      if (!b.btn || b.btn.exists === false) {
        buttons.splice(i, 1)
        continue
      }
      try {
        if (b.btn.inputEnabled !== enabled) b.btn.inputEnabled = enabled
        if (b.label && b.label.inputEnabled !== enabled) b.label.inputEnabled = enabled
      } catch (error) {}
    }
  }

  function openPrintsStore(ER) {
    var store = ER.screenStore
    if (!store || !ER.screenSwitcher_openOverlayScreen) return
    playClick()
    store.typeOpen = 'prints'
    store.currentPrintsItems = 0
    try {
      store.resetTabs()
      store.Btn_Tab_Prints.loadTexture('pak_game', 'Btn_Tab_Active')
    } catch (error) {}
    ER.screenSwitcher_openOverlayScreen(store)
  }

  // The in-game print button originally cycled to the next print on each click;
  // it should open the Table Prints shop instead.
  function rewireGamePrintButtons(ER) {
    var sg = ER.screenGame
    if (!sg) return
    var keys = ['img_prints', 'img_prints_mob']
    for (var i = 0; i < keys.length; i++) {
      var btn = sg[keys[i]]
      if (!btn || btn.__plpPrintsMenu || !btn.events) continue
      btn.__plpPrintsMenu = true
      btn.events.onInputDown.removeAll()
      btn.events.onInputDown.add(function () {
        openPrintsStore(ER)
      })
    }
  }

  function tick() {
    requestAnimationFrame(tick)
    try {
      var plp = window.__PLP
      if (!plp || !plp.game || !plp.ER) return
      rewireGamePrintButtons(plp.ER)
      var store = plp.ER.screenStore
      var storeVisible = !!(store && store.screenGroup && store.screenGroup.visible && store.typeOpen === 'prints')
      syncButtons(storeVisible)
      if (!storeVisible) return
      if (!store.items || !store.items.fake) return
      var game = plp.game
      if (!ensureTextures(game)) return
      var printsNames = plp.ER.screenGame && plp.ER.screenGame.printsNames
      if (!printsNames || !printsNames.length) return
      var fake = store.items.fake
      var kids = fake.children || []
      for (var i = 0; i < kids.length; i++) {
        var card = kids[i]
        if (!card || !card.item || card.item.productID === undefined) continue
        if (!card.__plpUsar) {
          decorateCard(plp, store, card, printsNames)
          if (card.__plpUsar && card.__plpUsar.__idx === undefined) {
            card.__plpUsarIndex = printsNames.indexOf(card.item.productID)
          }
        }
      }
      var cur = plp.ctrl && plp.ctrl.getPrint ? plp.ctrl.getPrint() : -1
      for (var j = 0; j < kids.length; j++) {
        var c2 = kids[j]
        if (!c2 || !c2.item) continue
        if (typeof c2.__plpUsarIndex === 'undefined' && printsNames.length) {
          c2.__plpUsarIndex = printsNames.indexOf(c2.item.productID)
        }
        if (c2.__plpUsar) {
          if (typeof c2.__plpUsar.__idx !== 'number') c2.__plpUsar.__idx = c2.__plpUsarIndex
          refreshCard(c2, cur)
        }
      }
    } catch (error) {}
  }

  requestAnimationFrame(tick)
})()
