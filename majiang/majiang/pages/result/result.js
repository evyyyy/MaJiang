const {
  loadGameState,
  saveGameState,
  loadPendingRound,
  clearPendingRound
} = require('../../utils/gameStore')

function formatWinText(breakdown, playersById) {
  if (!breakdown.win) return '无胡牌分'
  if (breakdown.win.type === 'selfDraw') {
    return `自摸: ${playersById[breakdown.win.winnerId]} +${breakdown.win.total}`
  }
  return `抢杠胡: ${playersById[breakdown.win.winnerId]} 收 ${playersById[breakdown.win.kongPlayerId]} ${breakdown.win.total}`
}

Page({
  data: {
    players: [],
    deltaRows: [],
    kongRows: [],
    notes: [],
    winText: '',
    pending: null
  },

  onShow() {
    const pending = loadPendingRound()
    if (!pending || !pending.result) {
      wx.showToast({ title: '没有待确认结果', icon: 'none' })
      wx.navigateBack()
      return
    }

    const state = loadGameState()
    const playersById = state.players.reduce((acc, p) => {
      acc[p.id] = p.name
      return acc
    }, {})

    const result = pending.result
    this.setData({
      pending,
      players: result.updatedScores.map((p) => ({
        name: playersById[p.id] || p.id,
        score: p.score
      })),
      deltaRows: state.players.map((p) => ({
        name: p.name,
        delta: result.delta[p.id]
      })),
      kongRows: result.breakdown.kong.map((k) => {
        if (k.type === 'exposed') {
          return `明杠: ${playersById[k.playerId]} 收 ${playersById[k.payerId]} ${k.total}`
        }
        return `${k.type === 'concealed' ? '暗杠' : '补杠'}: ${playersById[k.playerId]} +${k.total}`
      }),
      notes: result.breakdown.notes || [],
      winText: formatWinText(result.breakdown, playersById)
    })
  },

  onConfirm() {
    const { pending } = this.data
    const state = loadGameState()
    const historyEntry = {
      createdAt: Date.now(),
      roundInput: pending.roundInput,
      delta: pending.result.delta,
      breakdown: pending.result.breakdown,
      previousScores: pending.previousScores
    }
    const nextState = {
      players: pending.result.updatedScores,
      history: state.history.concat(historyEntry)
    }
    saveGameState(nextState)
    clearPendingRound()
    wx.reLaunch({
      url: '/pages/index/index'
    })
  },

  onBackEdit() {
    clearPendingRound()
    wx.navigateBack()
  }
})
