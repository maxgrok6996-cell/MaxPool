(function () {
  var visibleForMs = 6000
  var exitAfterMs = 5600

  function showMascot() {
    var wrapper = document.getElementById('swagWrapper') || document.body
    var style = document.createElement('style')
    style.textContent = `
      .plp-mascot-backdrop {
        position: fixed;
        inset: 0;
        z-index: 19;
        background: rgba(0, 0, 0, .58);
        pointer-events: none;
        animation: plp-mascot-dim-in 560ms ease-out both;
      }
      .plp-mascot-backdrop.plp-mascot-exit {
        animation: plp-mascot-dim-out 400ms ease-in both;
      }
      .plp-mascot-pop {
        position: fixed;
        z-index: 20;
        left: 50%;
        top: 50%;
        width: min(460px, 70vw, 62vh);
        max-height: 70vh;
        aspect-ratio: 1;
        transform: translate(-50%, -50%);
        transform-origin: center;
        animation: plp-mascot-enter 560ms cubic-bezier(.18,.82,.28,1.16) both;
        pointer-events: none;
        touch-action: none;
        will-change: transform, opacity;
      }
      .plp-mascot-pop img {
        display: block;
        width: 100%;
        height: auto;
        pointer-events: none;
        user-select: none;
        -webkit-user-drag: none;
        filter: drop-shadow(0 8px 12px rgba(0,0,0,.32));
      }
      .plp-mascot-pop.plp-mascot-exit {
        animation: plp-mascot-exit 400ms ease-in both;
      }
      @keyframes plp-mascot-dim-in {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes plp-mascot-dim-out {
        to { opacity: 0; }
      }
      @keyframes plp-mascot-enter {
        from { opacity: 0; transform: translate(-50%, calc(-50% + 28px)) scale(.78) rotate(-8deg); }
        to { opacity: 1; transform: translate(-50%, -50%) scale(1) rotate(0); }
      }
      @keyframes plp-mascot-exit {
        to { opacity: 0; transform: translate(-50%, calc(-50% + 18px)) scale(.86) rotate(5deg); }
      }
      @media (prefers-reduced-motion: reduce) {
        .plp-mascot-backdrop, .plp-mascot-backdrop.plp-mascot-exit,
        .plp-mascot-pop, .plp-mascot-pop.plp-mascot-exit { animation-duration: 1ms; }
      }
    `
    document.head.appendChild(style)

    var backdrop = document.createElement('div')
    backdrop.className = 'plp-mascot-backdrop'
    backdrop.setAttribute('aria-hidden', 'true')
    wrapper.appendChild(backdrop)

    var mascot = document.createElement('div')
    mascot.className = 'plp-mascot-pop'
    mascot.setAttribute('role', 'img')
    mascot.setAttribute('aria-label', 'Mascota de Pool Live Plus')

    var image = document.createElement('img')
    image.src = '/mascot.webp'
    image.alt = ''
    image.draggable = false
    mascot.appendChild(image)
    wrapper.appendChild(mascot)

    window.setTimeout(function () {
      mascot.classList.add('plp-mascot-exit')
      backdrop.classList.add('plp-mascot-exit')
    }, exitAfterMs)
    window.setTimeout(function () {
      mascot.remove()
      backdrop.remove()
      style.remove()
    }, visibleForMs)
  }

  function startWaitDots(game) {
    var dotCount = 0
    var waitingLabel = /^wait(?:t)?ing\.{0,3}$/i

    function updateWaitingText() {
      dotCount = dotCount % 3 + 1
      var seen = new Set()

      function visit(items, depth) {
        if (depth > 12) return

        for (var i = 0; i < (items || []).length; i++) {
          var item = items[i]
          if (!item || seen.has(item)) continue
          seen.add(item)

          if (typeof item.text === 'string') {
            var text = item.text.trim()
            var isWaiting = waitingLabel.test(text)
            if (isWaiting) {
              item.__plpAnimatedWaitDots = true
              if (item.__plpWaitOriginalY === undefined) item.__plpWaitOriginalY = item.y
            }

            if (item.__plpAnimatedWaitDots) {
              if (item.__plpWaitOriginalY === undefined) item.__plpWaitOriginalY = item.y

              if (isWaiting || /^\.{1,3}$/.test(text)) {
                item.y = Math.max(Number(item.__plpWaitOriginalY) || 0, (Number(game.height) || 1050) - 80)
                item.text = '.'.repeat(dotCount)
              } else {
                if (item.__plpWaitOriginalY !== undefined) item.y = item.__plpWaitOriginalY
                item.__plpAnimatedWaitDots = false
              }
            }
          }

          if (item.children && item.children.length) visit(item.children, depth + 1)
        }
      }

      visit(game.world && game.world.children, 0)
    }

    updateWaitingText()
    window.setInterval(updateWaitingText, 360)
  }

  function waitForGameReady() {
    var attempts = 0
    var poll = window.setInterval(function () {
      attempts += 1
      var game = window.__PLP && window.__PLP.game
      var ready = game && game.isBooted && game.state && game.state.current === 'StateGame'

      if (ready) {
        window.clearInterval(poll)
        startWaitDots(game)
        showMascot()
      } else if (attempts >= 1200) {
        window.clearInterval(poll)
      }
    }, 100)
  }

  waitForGameReady()
})()
