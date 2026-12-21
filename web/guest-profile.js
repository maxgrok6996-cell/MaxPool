(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory()
  } else {
    root.__PLP_GUEST_PROFILE = factory()
  }
})(typeof self !== 'undefined' ? self : this, function () {
  var CUE_COUNT = 146
  var PRINT_COUNT = 44
  var cues = []
  for (var i = 0; i < CUE_COUNT; i++) cues.push(i)
  var prints = []
  for (var j = 0; j < PRINT_COUNT; j++) prints.push(j)

  return {
    displayName: 'King',
    photoURL: 'picture.png',
    email: '',
    providerId: 'local',
    country: 'DEU',
    emailVerified: true,
    vip: true,
    admin: 1,
    rank: 14,
    winnings: 999999,
    Wins: 999,
    Losses: 0,
    coins: 999999999,
    golds: 999999,
    cues: cues,
    prints: prints,
  }
})
