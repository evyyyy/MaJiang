const {
  loadGameState,
  saveGameState,
  undoLastRound,
  getInitialState,
  clearPendingRound
} = require('../../utils/gameStore')

Page({
  data: {
    players: [],
    historyCount: 0
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const state = loadGameState()
    this.setData({
      players: state.players,
      historyCount: state.history.length
    })
  },

  goNewRound() {
    wx.navigateTo({
      url: '/pages/round/round'
    })
  },

  onUndoLastRound() {
    const state = undoLastRound()
    this.setData({
      players: state.players,
      historyCount: state.history.length
    })
    wx.showToast({
      title: '已撤销上一局',
      icon: 'none'
    })
  },

  onResetGame() {
    wx.showModal({
      title: '重置整局',
      content: '将清空历史并把4位玩家分数重置为100，是否继续？',
      confirmColor: '#dc2626',
      success: ({ confirm }) => {
        if (!confirm) return
        const nextState = getInitialState()
        saveGameState(nextState)
        clearPendingRound()
        this.setData({
          players: nextState.players,
          historyCount: 0
        })
        wx.showToast({
          title: '已重置',
          icon: 'none'
        })
      }
    })
  }
})
