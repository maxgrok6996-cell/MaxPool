(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory()
  } else {
    root.__PLP_BOT_PROFILE = factory()
  }
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    user_id: 'bot-ar-01',
    uid: 'bot-ar-01',
    displayName: 'NahuelPampa',
    photoURL: 'bot-avatar.png',
    email: '',
    providerId: 'bot',
    country: 'AR',
    emailVerified: true,
    vip: false,
    admin: 0,
    rank: 14,
    winnings: 985000,
    Wins: 412,
    Losses: 137,
    coins: 1250000,
    golds: 3400,
    cue: 'cue_blackDragon',
    isBot: true,
  }
})
