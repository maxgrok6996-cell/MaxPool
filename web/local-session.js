(function () {
  var PROBE_TIMEOUT_MS = 2000
  var sessionServerAvailable = false

  function probeSessionServer() {
    if (typeof fetch !== 'function' || typeof AbortController !== 'function') return
    var controller = new AbortController()
    var timer = setTimeout(function () { controller.abort() }, PROBE_TIMEOUT_MS)
    fetch('/socket.io/?EIO=4&transport=polling&t=' + Date.now(), {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then(function (response) { return response.ok ? response.text() : '' })
      .then(function (body) { sessionServerAvailable = body.charAt(0) === '0' })
      .catch(function () { sessionServerAvailable = false })
      .then(function () { clearTimeout(timer) })
  }

  function decodePayload(raw) {
    if (raw && typeof raw === 'object') return raw
    if (typeof raw !== 'string') return {}
    var text = raw
    if (text.charAt(0) !== '{') {
      text = ''
      for (var i = 0; i < raw.length; i++) text += String.fromCharCode(raw.charCodeAt(i) - 3)
    }
    try {
      return JSON.parse(text)
    } catch (error) {
      return {}
    }
  }

  function copyProfile(base) {
    var profile = {}
    for (var key in base) {
      profile[key] = Array.isArray(base[key]) ? base[key].slice() : base[key]
    }
    return profile
  }

  function createLocalProfile(payload) {
    var base = window.__PLP_GUEST_PROFILE || {}
    var isGuest = Boolean(payload.uid && payload.id && payload.uid !== payload.id)
    var profile = copyProfile(base)
    var now = Date.now()
    profile.user_id = isGuest ? 'local-player' : String(payload.id || payload.user_id || payload.uid || 'local-player')
    if (!isGuest && payload.displayName) profile.displayName = payload.displayName
    if (!isGuest && payload.photoURL) profile.photoURL = payload.photoURL
    if (!isGuest && payload.email) profile.email = payload.email
    if (payload.country && payload.country !== 'unknown' && payload.country.length >= 3) profile.country = payload.country
    profile.createTime = now
    profile.lastLogin = now
    return profile
  }

  function createBot() {
    var base = window.__PLP_BOT_PROFILE || {
      user_id: 'bot-ar-01',
      uid: 'bot-ar-01',
      displayName: 'NahuelPampa',
      photoURL: 'bot-avatar.png',
      country: 'AR',
      providerId: 'bot',
      rank: 14,
      winnings: 985000,
      Wins: 412,
      Losses: 137,
      coins: 1250000,
      golds: 3400,
      cue: 'cue_blackDragon',
      isBot: true,
    }
    var bot = copyProfile(base)
    bot.user_id = bot.user_id || 'bot-ar-01'
    bot.uid = bot.uid || bot.user_id
    bot.cues = Array.isArray(bot.cues) ? bot.cues : []
    bot.isBot = true
    return bot
  }

  function readGameContext() {
    var plp = window.__PLP
    var ee = plp && plp.EE
    var m6 = plp && plp.M6
    var level = (ee && ee.currentLevel) || {}
    var me = null
    try { me = m6 && m6.getUser ? m6.getUser() : null } catch (error) {}
    return { level: level, me: me }
  }

  function createLocalSocket() {
    var listeners = {}
    var state = { profile: null, bot: null, match: null, pendingMatchTimer: null, matchSeq: 0 }

    function fire(event, args) {
      var list = (listeners[event] || []).slice()
      for (var i = 0; i < list.length; i++) list[i].apply(socket, args)
    }

    function getProfile() {
      if (!state.profile) {
        if (state.ctx && state.ctx.me) state.profile = state.ctx.me
        else state.profile = createLocalProfile({})
      }
      return state.profile
    }

    function getBot() {
      if (!state.bot) state.bot = createBot()
      return state.bot
    }

    function rankingPage(sort, offset) {
      if (offset > 0) return []
      var me = getProfile()
      var bot = getBot()
      var rows = [
        { user_id: 'p-1001', displayName: 'TacoLeyenda', photoURL: 'picture.png', winnings: 1480000, org_winnings: 1480000 },
        { user_id: bot.user_id, displayName: bot.displayName, photoURL: bot.photoURL, winnings: bot.winnings, org_winnings: bot.winnings, country: 'AR' },
        { user_id: 'p-1002', displayName: 'ReyDelPano', photoURL: 'picture.png', winnings: 742000, org_winnings: 742000 },
        { user_id: me.user_id, displayName: me.displayName, photoURL: me.photoURL || 'picture.png', winnings: me.winnings, org_winnings: me.winnings, country: me.country },
        { user_id: 'p-1003', displayName: 'PoolMasterAR', photoURL: 'picture.png', winnings: 515000, org_winnings: 515000, country: 'AR' },
      ]
      rows.sort(function (a, b) { return b.winnings - a.winnings })
      return rows
    }

    function startBotMatch(payload, ack) {
      var ctx = readGameContext()
      var me = getProfile()
      var bot = getBot()
      var level = ctx.level || {}
      var src = payload || {}
      var rank = Number(level.rank) || 14
      var bet = Number(level.bet) || 10
      var levelID = src.levelID || level.levelID || 'moesPub'
      var modeID = src.modeID || 'playNow'
      state.matchSeq++
      var matchId = 'bot-' + Date.now() + '-' + state.matchSeq
      var breaker = Math.random() < 0.5 ? me.user_id : bot.user_id
      var info = {
        status: 'getInfo',
        isBot: true,
        match_id: matchId,
        levelID: levelID,
        modeID: modeID,
        rank: rank,
        bet: bet,
        is_BreakID: breaker,
        user_id: me.user_id,
        user_id2: bot.user_id,
        users: {},
      }
      info.users[me.user_id] = copyProfile(me)
      info.users[bot.user_id] = copyProfile(bot)
      state.match = info

      if (ack) setTimeout(function () { ack(Object.assign({ create: true, start: true }, info)) }, 420)
      clearTimeout(state.pendingMatchTimer)
      state.pendingMatchTimer = setTimeout(function () {
        fire('statusMatch', [JSON.parse(JSON.stringify(info))])
      }, 980)
    }

    function emitUpdateUser() {
      var me = getProfile()
      fire('updateUser', [{
        user_id: me.user_id,
        winnings: me.winnings,
        Wins: me.Wins,
        Losses: me.Losses,
        coins: me.coins,
        golds: me.golds,
      }])
    }

    var serverHandlers = {
      join: function (args, ack) {
        state.ctx = readGameContext()
        state.profile = state.ctx.me ? state.ctx.me : createLocalProfile(decodePayload(args[0]))
        if (ack) ack(state.profile)
      },
      ping: function (args, ack) {
        var now = Date.now()
        if (ack) ack(now, 0, now + 60000)
      },
      getShop: function (args, ack) {
        if (ack) ack([])
      },
      matchplayNew: function (args, ack) {
        startBotMatch(decodePayload(args[0]), ack)
      },
      matchcancel: function (args, ack) {
        clearTimeout(state.pendingMatchTimer)
        state.pendingMatchTimer = null
        state.match = null
        if (ack) ack({ removed: true })
      },
      winGame: function (args, ack) {
        var payload = decodePayload(args[0]) || {}
        var me = getProfile()
        var bot = getBot()
        var match = state.match || {}
        var bet = Number(match.bet) || 10
        if (payload.winnerID && payload.winnerID !== me.user_id) {
          me.Losses = (Number(me.Losses) || 0) + 1
          me.winnings = Math.max(0, (Number(me.winnings) || 0) - bet)
          bot.Wins = (Number(bot.Wins) || 0) + 1
        } else if (payload.winnerID) {
          me.Wins = (Number(me.Wins) || 0) + 1
          me.winnings = (Number(me.winnings) || 0) + bet * 2
          bot.Losses = (Number(bot.Losses) || 0) + 1
        }
        setTimeout(emitUpdateUser, 500)
        if (ack) ack({ ok: true })
      },
      getRanking: function (args, ack) {
        var payload = decodePayload(args[0]) || {}
        if (ack) ack(rankingPage(payload.sort, Number(payload.offset) || 0))
      },
      getHistory: function (args, ack) {
        if (ack) ack([])
      },
      getBonus: function (args, ack) {
        if (ack) ack({ timeBonus: Date.now() + 24 * 3600 * 1000, coins: 0 })
      },
      getUser: function (args, ack) {
        if (ack) ack(getProfile())
      },
      buyProduct: function (args, ack) {
        var payload = decodePayload(args[0]) || {}
        var me = getProfile()
        var index = Number(payload.item_id)
        if (isFinite(index) && Array.isArray(me.cues) && me.cues.indexOf(index) < 0) me.cues.push(index)
        if (ack) ack({ productID: payload.productID || 'cue' })
      },
      sellProduct: function (args, ack) {
        var payload = decodePayload(args[0]) || {}
        var me = getProfile()
        var index = Number(payload.item_id)
        var pos = Array.isArray(me.cues) ? me.cues.indexOf(index) : -1
        if (pos >= 0) me.cues.splice(pos, 1)
        if (ack) ack({ productID: payload.productID || 'cue' })
      },
      reconnectedSocket: function (args, ack) {
        if (ack) ack({ done: true })
      },
      connectPlayer: function (args, ack) {
        if (ack) ack({ ok: true })
      },
      clearTime: function (args, ack) {
        if (ack) ack({ ok: true })
      },
      stickShot: function (args, ack) {
        if (!ack) return
        var shot = (args[0] && typeof args[0] === 'object') ? args[0] : (decodePayload(args[0]) || {})
        setTimeout(function () {
          ack(JSON.parse(JSON.stringify(shot)))
        }, 0)
      },
      awgawgagwe: function (args, ack) {
        if (ack) ack({})
      },
    }

    var socket = {
      connected: false,
      disconnected: true,
      id: 'local-session',
      io: {
        engine: {
          on: function () { return this },
          once: function () { return this },
          off: function () { return this },
        },
      },
      on: function (event, handler) {
        if (typeof handler === 'function') (listeners[event] = listeners[event] || []).push(handler)
        return socket
      },
      once: function (event, handler) {
        if (typeof handler !== 'function') return socket
        var wrapper = function () {
          socket.off(event, wrapper)
          handler.apply(socket, arguments)
        }
        return socket.on(event, wrapper)
      },
      off: function (event, handler) {
        var list = listeners[event]
        if (!list) return socket
        if (!handler) {
          delete listeners[event]
          return socket
        }
        var index = list.indexOf(handler)
        if (index >= 0) list.splice(index, 1)
        return socket
      },
      removeListener: function (event, handler) { return socket.off(event, handler) },
      removeAllListeners: function () { listeners = {}; return socket },
      onAny: function () { return socket },
      emit: function (event) {
        var args = Array.prototype.slice.call(arguments, 1)
        var ack = args.length && typeof args[args.length - 1] === 'function' ? args[args.length - 1] : null
        var handler = serverHandlers[event]
        var callArgs = ack ? args.slice(0, -1) : args
        if (handler) {
          try {
            handler(callArgs, ack)
          } catch (error) {
            if (ack) setTimeout(function () { ack(false) }, 0)
          }
        } else if (ack) {
          setTimeout(function () { ack({ ok: true }) }, 0)
        }
        return socket
      },
      connect: function () { return socket },
      disconnect: function () {
        if (!socket.connected) return socket
        socket.connected = false
        socket.disconnected = true
        setTimeout(function () { fire('disconnect', ['io client disconnect']) }, 0)
        return socket
      },
      close: function () { return socket.disconnect() },
    }

    setTimeout(function () {
      socket.connected = true
      socket.disconnected = false
      fire('connect', [])
    }, 0)

    return socket
  }

  probeSessionServer()

  window.__PLP_IO = function (opts) {
    if (sessionServerAvailable && typeof window.io === 'function') {
      return window.io('/', opts)
    }
    return createLocalSocket()
  }
})()
