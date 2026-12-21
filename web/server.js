const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { Server } = require('socket.io')
const guestProfile = require('./guest-profile.js')
const botProfile = require('./bot-profile.js')

const root = __dirname
const port = Number(process.env.PORT) || 3000

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.zip': 'application/zip',
}

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cache-Control': 'no-cache',
}

function resolvePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0])
  const relative = decoded === '/' ? '/index.html' : decoded
  const filePath = path.resolve(root, '.' + relative)
  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    return null
  }
  return filePath
}

function sendError(res, status, message) {
  res.writeHead(status, { ...BASE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(message)
}

function buildFirebaseConfig() {
  const apiKey = process.env.FIREBASE_API_KEY
  const projectId = process.env.FIREBASE_PROJECT_ID
  if (!apiKey || !projectId || !/^AIza[\w-]{35}$/.test(apiKey)) return null

  return {
    apiKey,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.FIREBASE_APP_ID || '',
    measurementId: process.env.FIREBASE_MEASUREMENT_ID || '',
  }
}

function sendFirebaseConfigScript(res) {
  const config = buildFirebaseConfig()
  const body = `window.__PLP_FIREBASE_CONFIG = ${config ? JSON.stringify(config) : 'null'};\n`
  res.writeHead(200, { ...BASE_HEADERS, 'Content-Type': MIME_TYPES['.js'] })
  res.end(body)
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendError(res, 405, 'Method Not Allowed')
    return
  }

  if ((req.url || '').split('?')[0] === '/firebase-config.js') {
    sendFirebaseConfigScript(res)
    return
  }

  let filePath
  try {
    filePath = resolvePath(req.url || '/')
  } catch {
    sendError(res, 400, 'Bad Request')
    return
  }

  if (!filePath) {
    sendError(res, 403, 'Forbidden')
    return
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      sendError(res, 404, 'Not Found')
      return
    }

    const ext = path.extname(filePath).toLowerCase()
    const headers = {
      ...BASE_HEADERS,
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
    }

    const range = req.headers.range
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range)
      if (match) {
        let start = match[1] === '' ? null : Number(match[1])
        let end = match[2] === '' ? null : Number(match[2])
        if (start === null && end !== null) {
          start = Math.max(stats.size - end, 0)
          end = stats.size - 1
        } else {
          start = start ?? 0
          end = end === null ? stats.size - 1 : Math.min(end, stats.size - 1)
        }
        if (start > end || start >= stats.size) {
          res.writeHead(416, { ...headers, 'Content-Range': `bytes */${stats.size}` })
          res.end()
          return
        }
        headers['Content-Range'] = `bytes ${start}-${end}/${stats.size}`
        headers['Content-Length'] = end - start + 1
        res.writeHead(206, headers)
        if (req.method === 'HEAD') {
          res.end()
          return
        }
        fs.createReadStream(filePath, { start, end }).pipe(res)
        return
      }
    }

    headers['Content-Length'] = stats.size
    res.writeHead(200, headers)
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    fs.createReadStream(filePath).pipe(res)
  })
})

const io = new Server(server, {
  cors: { origin: true, credentials: true },
  maxHttpBufferSize: 2e6,
})

const localUsers = new Map()
const botUser = {
  ...botProfile,
  cues: Array.isArray(botProfile.cues) ? botProfile.cues.slice() : [],
}
botUser.isBot = true

const LEVEL_META = {
  moesPub: { rank: 1, bet: 10 },
  royalCasino: { rank: 15, bet: 100000 },
  royalCasinoPro: { rank: 16, bet: 250000 },
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

// The client shifts every character code of its JSON payload by +3 before sending it.
function decodeClientPayload(raw) {
  if (raw && typeof raw === 'object') return raw
  if (typeof raw !== 'string') return {}
  let text = raw
  if (!text.startsWith('{')) {
    text = Array.from(text, (char) => String.fromCharCode(char.charCodeAt(0) - 3)).join('')
  }
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

function createLocalUser(payload) {
  // The bundled guest profile ships with a hardcoded uid/id pair; real Google profiles use the same value for both.
  const isGuest = Boolean(payload.uid && payload.id && payload.uid !== payload.id)
  const userId = isGuest ? 'local-player' : String(payload.id || payload.user_id || payload.uid || 'local-player')
  const existing = localUsers.get(userId)
  if (existing) return existing

  const now = Date.now()
  const user = {
    ...guestProfile,
    cues: guestProfile.cues.slice(),
    prints: Array.isArray(guestProfile.prints) ? guestProfile.prints.slice() : [],
    user_id: userId,
    displayName: isGuest ? guestProfile.displayName : payload.displayName || guestProfile.displayName,
    photoURL: isGuest ? guestProfile.photoURL : payload.photoURL || guestProfile.photoURL,
    email: isGuest ? '' : payload.email || '',
    providerId: payload.providerId || guestProfile.providerId,
    country: guestProfile.country || payload.country || 'unknown',
    createTime: now,
    lastLogin: now,
  }
  localUsers.set(userId, user)
  return user
}

function getAck(args) {
  return typeof args[args.length - 1] === 'function' ? args[args.length - 1] : null
}

function rankingPage(user, offset) {
  if (offset > 0) return []
  const rows = [
    { user_id: 'p-1001', displayName: 'TacoLeyenda', photoURL: 'picture.png', winnings: 1480000, org_winnings: 1480000 },
    { user_id: botUser.user_id, displayName: botUser.displayName, photoURL: botUser.photoURL, winnings: botUser.winnings, org_winnings: botUser.winnings, country: 'AR' },
    { user_id: 'p-1002', displayName: 'ReyDelPano', photoURL: 'picture.png', winnings: 742000, org_winnings: 742000 },
    { user_id: user.user_id, displayName: user.displayName, photoURL: user.photoURL || 'picture.png', winnings: user.winnings, org_winnings: user.winnings, country: user.country },
    { user_id: 'p-1003', displayName: 'PoolMasterAR', photoURL: 'picture.png', winnings: 515000, org_winnings: 515000, country: 'AR' },
  ]
  return rows.sort((a, b) => b.winnings - a.winnings)
}

io.on('connection', (socket) => {
  let user = null
  let pendingMatch = null
  let matchSeq = 0

  function currentUser() {
    return user || localUsers.get('local-player') || createLocalUser({})
  }

  socket.on('join', (raw, ack) => {
    const payload = decodeClientPayload(raw)
    user = createLocalUser(payload)
    if (typeof ack === 'function') ack({ ...user, cues: user.cues, prints: user.prints })
  })

  socket.on('ping', (_zero, ack) => {
    if (typeof ack === 'function') ack(Date.now(), 0, Date.now() + 60000)
  })

  socket.on('matchplayNew', (raw, ...rest) => {
    const ack = getAck(rest)
    const payload = decodeClientPayload(raw) || {}
    const me = currentUser()
    const meta = LEVEL_META[payload.levelID] || LEVEL_META.moesPub
    const bot = clone(botUser)
    matchSeq += 1
    const matchId = `bot-${Date.now()}-${matchSeq}`
    const info = {
      status: 'getInfo',
      isBot: true,
      match_id: matchId,
      levelID: payload.levelID || 'moesPub',
      modeID: payload.modeID || 'playNow',
      rank: meta.rank,
      bet: meta.bet,
      is_BreakID: Math.random() < 0.5 ? me.user_id : bot.user_id,
      user_id: me.user_id,
      user_id2: bot.user_id,
      users: {},
    }
    info.users[me.user_id] = clone(me)
    info.users[bot.user_id] = clone(bot)
    socket.data.match = info

    if (ack) setTimeout(() => ack({ create: true, start: true, ...info }), 420)
    clearTimeout(pendingMatch)
    pendingMatch = setTimeout(() => {
      socket.emit('statusMatch', clone(info))
    }, 980)
  })

  socket.on('matchcancel', (_raw, ...rest) => {
    const ack = getAck(rest)
    clearTimeout(pendingMatch)
    pendingMatch = null
    socket.data.match = null
    if (ack) ack({ removed: true })
  })

  socket.on('winGame', (raw, ...rest) => {
    const ack = getAck(rest)
    const payload = decodeClientPayload(raw) || {}
    const me = currentUser()
    const match = socket.data.match || {}
    const bet = Math.max(10, Number(match.bet) || 10)
    if (payload.winnerID && payload.winnerID !== me.user_id) {
      me.Losses = (Number(me.Losses) || 0) + 1
      me.winnings = Math.max(0, (Number(me.winnings) || 0) - bet)
      botUser.Wins = (Number(botUser.Wins) || 0) + 1
    } else if (payload.winnerID) {
      me.Wins = (Number(me.Wins) || 0) + 1
      me.winnings = (Number(me.winnings) || 0) + bet * 2
      botUser.Losses = (Number(botUser.Losses) || 0) + 1
    }
    setTimeout(() => {
      socket.emit('updateUser', {
        user_id: me.user_id,
        winnings: me.winnings,
        Wins: me.Wins,
        Losses: me.Losses,
        coins: me.coins,
        golds: me.golds,
      })
    }, 500)
    if (ack) ack({ ok: true })
  })

  socket.on('getRanking', (raw, ...rest) => {
    const ack = getAck(rest)
    const payload = decodeClientPayload(raw) || {}
    if (ack) ack(rankingPage(currentUser(), Number(payload.offset) || 0))
  })

  socket.on('getHistory', (_raw, ...rest) => {
    const ack = getAck(rest)
    if (ack) ack([])
  })

  socket.on('getShop', (_raw, ...rest) => {
    const ack = getAck(rest)
    if (ack) ack([])
  })

  socket.on('getBonus', (_raw, ...rest) => {
    const ack = getAck(rest)
    if (ack) ack({ timeBonus: Date.now() + 24 * 3600 * 1000, coins: 0 })
  })

  socket.on('getUser', (_raw, ...rest) => {
    const ack = getAck(rest)
    if (ack) ack(currentUser())
  })

  socket.on('buyProduct', (raw, ...rest) => {
    const ack = getAck(rest)
    const payload = decodeClientPayload(raw) || {}
    const me = currentUser()
    const index = Number(payload.item_id)
    if (Number.isFinite(index) && Array.isArray(me.cues) && me.cues.indexOf(index) < 0) me.cues.push(index)
    if (ack) ack({ productID: payload.productID || 'cue' })
  })

  socket.on('sellProduct', (raw, ...rest) => {
    const ack = getAck(rest)
    const payload = decodeClientPayload(raw) || {}
    const me = currentUser()
    const index = Number(payload.item_id)
    const pos = Array.isArray(me.cues) ? me.cues.indexOf(index) : -1
    if (pos >= 0) me.cues.splice(pos, 1)
    if (ack) ack({ productID: payload.productID || 'cue' })
  })

  socket.on('reconnectedSocket', (_raw, ...rest) => {
    const ack = getAck(rest)
    if (ack) ack({ done: true })
  })

  // Bot matches route every shot (player and bot) through stickShot and only
  // execute it once the ack echoes the shot vector back.
  socket.on('stickShot', (raw, ...rest) => {
    const ack = getAck(rest)
    if (!ack) return
    const shot = (typeof raw === 'object' && raw) || decodeClientPayload(raw) || {}
    ack(clone(shot))
  })

  socket.onAny((event, ...args) => {
    if (event !== 'ping') console.log('[v0] socket event:', event, typeof args[0] === 'string' ? args[0].slice(0, 600) : JSON.stringify(args[0] || null).slice(0, 600))
    if (event === 'stickShot') return
    if (event === 'join' || event === 'ping' || event === 'matchplayNew' || event === 'matchcancel' || event === 'winGame') return
    if (event === 'getRanking' || event === 'getHistory' || event === 'getShop' || event === 'getBonus' || event === 'getUser') return
    if (event === 'buyProduct' || event === 'sellProduct' || event === 'reconnectedSocket') return
    const ack = typeof args[args.length - 1] === 'function' ? args[args.length - 1] : null
    if (ack) ack({ ok: true })
  })
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Pool Live Plus running at http://localhost:${port}`)
})
