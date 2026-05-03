const app = getApp()

function getDefaultPlayers() {
  return [
    { id: 'p1', name: '玩家1', score: 100 },
    { id: 'p2', name: '玩家2', score: 100 },
    { id: 'p3', name: '玩家3', score: 100 },
    { id: 'p4', name: '玩家4', score: 100 }
  ]
}

function getInitialState() {
  return {
    players: getDefaultPlayers(),
    history: []
  }
}

function loadGameState() {
  const key = app.globalData.storageKey
  const saved = wx.getStorageSync(key)
  if (!saved || !saved.players || saved.players.length !== 4) {
    return getInitialState()
  }
  return saved
}

function saveGameState(state) {
  wx.setStorageSync(app.globalData.storageKey, state)
}

function savePendingRound(payload) {
  wx.setStorageSync(app.globalData.pendingRoundKey, payload)
}

function loadPendingRound() {
  return wx.getStorageSync(app.globalData.pendingRoundKey)
}

function clearPendingRound() {
  wx.removeStorageSync(app.globalData.pendingRoundKey)
}

function undoLastRound() {
  const state = loadGameState()
  if (!state.history.length) {
    return state
  }
  const history = state.history.slice()
  const last = history.pop()
  const revertedPlayers = state.players.map((p) => ({
    ...p,
    score: last.previousScores[p.id]
  }))
  const nextState = { players: revertedPlayers, history }
  saveGameState(nextState)
  return nextState
}

module.exports = {
  getDefaultPlayers,
  getInitialState,
  loadGameState,
  saveGameState,
  savePendingRound,
  loadPendingRound,
  clearPendingRound,
  undoLastRound
}
