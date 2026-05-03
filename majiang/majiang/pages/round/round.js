const { loadGameState, saveGameState, savePendingRound } = require('../../utils/gameStore')
const { calculateRoundResult } = require('../../utils/scoring')

function buildKongCount(players, value) {
  return players.map((p) => ({ playerId: p.id, count: value }))
}

Page({
  data: {
    players: [],
    playerNames: [],
    playerNameMap: {},
    canEditNames: false,
    bonusOptions: [0, 1, 2, 3, 4],
    isDraw: false,
    winnerId: '',
    winType: 'selfDraw',
    robbedKongFromId: '',
    bonusHits: 0,
    concealed: [],
    added: [],
    exposed: [
      { playerId: '', payerId: '', count: 0 }
    ],
    errorMsg: ''
  },

  onLoad() {
    const state = loadGameState()
    const players = state.players
    const playerNameMap = players.reduce((acc, p) => {
      acc[p.id] = p.name
      return acc
    }, {})
    this.setData({
      players,
      playerNames: players.map((p) => p.name),
      playerNameMap,
      canEditNames: state.history.length === 0,
      winnerId: players[0].id,
      robbedKongFromId: players[1].id,
      concealed: buildKongCount(players, 0),
      added: buildKongCount(players, 0),
      exposed: [{ playerId: players[0].id, payerId: players[1].id, count: 0 }]
    })
  },

  onPlayerNameInput(e) {
    if (!this.data.canEditNames) return
    const { index } = e.currentTarget.dataset
    const players = this.data.players.slice()
    const i = Number(index)
    const fallback = `玩家${i + 1}`
    const nextName = (e.detail.value || '').trim() || fallback
    players[i] = { ...players[i], name: nextName }
    const playerNameMap = players.reduce((acc, p) => {
      acc[p.id] = p.name
      return acc
    }, {})
    this.setData({
      players,
      playerNames: players.map((p) => p.name),
      playerNameMap
    })
  },

  onToggleDraw(e) {
    this.setData({
      isDraw: e.detail.value,
      errorMsg: ''
    })
  },

  onWinnerTap(e) {
    const winnerId = e.currentTarget.dataset.playerId
    let robbedKongFromId = this.data.robbedKongFromId
    if (robbedKongFromId === winnerId) {
      robbedKongFromId = this.data.players.find((p) => p.id !== winnerId).id
    }
    this.setData({ winnerId, robbedKongFromId })
  },

  onWinTypeChange(e) {
    this.setData({
      winType: e.currentTarget.dataset.type
    })
  },

  onRobbedFromChange(e) {
    const idx = Number(e.detail.value)
    this.setData({
      robbedKongFromId: this.data.players[idx].id
    })
  },

  onBonusTap(e) {
    const value = Number(e.currentTarget.dataset.value)
    this.setData({ bonusHits: value })
  },

  updateCount(listName, index, nextCount) {
    const list = this.data[listName].slice()
    list[index].count = Math.max(0, nextCount)
    this.setData({ [listName]: list })
  },

  onStepCount(e) {
    const { listName, index, step } = e.currentTarget.dataset
    const target = this.data[listName][index]
    this.updateCount(listName, Number(index), target.count + Number(step))
  },

  onExposedPlayerChange(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const selected = this.data.players[Number(e.detail.value)].id
    const exposed = this.data.exposed.slice()
    exposed[idx].playerId = selected
    this.setData({ exposed })
  },

  onExposedPayerChange(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const selected = this.data.players[Number(e.detail.value)].id
    const exposed = this.data.exposed.slice()
    exposed[idx].payerId = selected
    this.setData({ exposed })
  },

  addExposedRow() {
    const first = this.data.players[0].id
    const second = this.data.players[1].id
    const exposed = this.data.exposed.concat([{ playerId: first, payerId: second, count: 0 }])
    this.setData({ exposed })
  },

  removeExposedRow(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const exposed = this.data.exposed.slice()
    if (exposed.length === 1) {
      exposed[0] = { ...exposed[0], count: 0 }
    } else {
      exposed.splice(idx, 1)
    }
    this.setData({ exposed })
  },

  onSubmit() {
    let state = loadGameState()
    try {
      if (this.data.canEditNames) {
        state = {
          ...state,
          players: this.data.players
        }
        saveGameState(state)
      }
      const roundInput = this.buildRoundInput()
      const result = calculateRoundResult(state, roundInput)
      savePendingRound({
        roundInput,
        result,
        previousScores: state.players.reduce((acc, p) => {
          acc[p.id] = p.score
          return acc
        }, {})
      })
      wx.navigateTo({
        url: '/pages/result/result'
      })
    } catch (error) {
      this.setData({ errorMsg: error.message || '输入有误' })
    }
  },

  buildRoundInput() {
    if (this.data.isDraw) {
      return {
        isDraw: true,
        winnerId: null,
        winType: 'selfDraw',
        bonusHits: 0,
        kongs: { concealed: [], added: [], exposed: [] }
      }
    }

    const filteredExposed = this.data.exposed.filter((item) => item.count > 0)
    return {
      isDraw: false,
      winnerId: this.data.winnerId,
      winType: this.data.winType,
      robbedKongFromId: this.data.winType === 'robKong' ? this.data.robbedKongFromId : null,
      bonusHits: this.data.bonusHits,
      kongs: {
        concealed: this.data.concealed,
        added: this.data.added,
        exposed: filteredExposed
      }
    }
  }
})
