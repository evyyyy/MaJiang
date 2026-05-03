const BASE_WIN = 2
const PLAYER_COUNT = 4

function validateRoundInput(roundInput) {
  if (!roundInput || typeof roundInput !== 'object') {
    throw new Error('roundInput is required')
  }
  if (typeof roundInput.isDraw !== 'boolean') {
    throw new Error('isDraw must be boolean')
  }
  if (!roundInput.isDraw) {
    if (!roundInput.winnerId) {
      throw new Error('winnerId is required when round is not draw')
    }
    if (!['selfDraw', 'robKong'].includes(roundInput.winType)) {
      throw new Error('winType must be selfDraw or robKong')
    }
  }

  const bonusHits = roundInput.bonusHits || 0
  if (!Number.isInteger(bonusHits) || bonusHits < 0 || bonusHits > 4) {
    throw new Error('bonusHits must be an integer between 0 and 4')
  }
}

function createEmptyDelta(players) {
  const delta = {}
  players.forEach((p) => {
    delta[p.id] = 0
  })
  return delta
}

function transfer(delta, fromId, toId, amount) {
  if (!amount) return
  delta[fromId] -= amount
  delta[toId] += amount
}

function safeCount(value) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error('Kong count must be a non-negative integer')
  }
  return value
}

function calculateRoundResult(gameState, roundInput) {
  const players = gameState.players || []
  if (players.length !== PLAYER_COUNT) {
    throw new Error('Game must have exactly 4 players')
  }
  validateRoundInput(roundInput)

  const playerIds = players.map((p) => p.id)
  const delta = createEmptyDelta(players)
  const breakdown = {
    isDraw: roundInput.isDraw,
    kong: [],
    win: null,
    notes: []
  }

  if (roundInput.isDraw) {
    breakdown.notes.push('Draw round: all kong and win scores are canceled.')
    return {
      updatedScores: players.map((p) => ({ ...p, score: p.score })),
      delta,
      breakdown,
      isZeroSum: true
    }
  }

  const winnerId = roundInput.winnerId
  if (!playerIds.includes(winnerId)) {
    throw new Error('winnerId is invalid')
  }

  const otherIds = playerIds.filter((id) => id !== winnerId)
  const kongs = roundInput.kongs || {}
  const concealed = kongs.concealed || []
  const added = kongs.added || []
  const exposed = kongs.exposed || []

  concealed.forEach((item) => {
    const count = safeCount(item.count || 0)
    if (count === 0) return
    if (!playerIds.includes(item.playerId)) {
      throw new Error('Invalid concealed kong playerId')
    }
    const amountPerPlayer = 2 * count
    playerIds.filter((id) => id !== item.playerId).forEach((payerId) => {
      transfer(delta, payerId, item.playerId, amountPerPlayer)
    })
    breakdown.kong.push({
      type: 'concealed',
      playerId: item.playerId,
      count,
      total: amountPerPlayer * 3
    })
  })

  added.forEach((item) => {
    const count = safeCount(item.count || 0)
    if (count === 0) return
    if (!playerIds.includes(item.playerId)) {
      throw new Error('Invalid added kong playerId')
    }
    let effectiveCount = count
    if (roundInput.winType === 'robKong' && roundInput.robbedKongFromId === item.playerId) {
      effectiveCount = Math.max(0, count - 1)
      breakdown.notes.push('One added kong was robbed and gives no kong reward.')
    }
    if (effectiveCount === 0) return
    const amountPerPlayer = 1 * effectiveCount
    playerIds.filter((id) => id !== item.playerId).forEach((payerId) => {
      transfer(delta, payerId, item.playerId, amountPerPlayer)
    })
    breakdown.kong.push({
      type: 'added',
      playerId: item.playerId,
      count: effectiveCount,
      total: amountPerPlayer * 3
    })
  })

  exposed.forEach((item) => {
    const count = safeCount(item.count || 0)
    if (count === 0) return
    if (!playerIds.includes(item.playerId) || !playerIds.includes(item.payerId)) {
      throw new Error('Invalid exposed kong playerId or payerId')
    }
    if (item.playerId === item.payerId) {
      throw new Error('Exposed kong payer cannot equal player')
    }
    const amount = 3 * count
    transfer(delta, item.payerId, item.playerId, amount)
    breakdown.kong.push({
      type: 'exposed',
      playerId: item.playerId,
      payerId: item.payerId,
      count,
      total: amount
    })
  })

  const hits = roundInput.bonusHits || 0
  const perPlayerPay = BASE_WIN * (1 + hits)
  const winTotal = perPlayerPay * 3

  if (roundInput.winType === 'selfDraw') {
    otherIds.forEach((payerId) => {
      transfer(delta, payerId, winnerId, perPlayerPay)
    })
    breakdown.win = {
      type: 'selfDraw',
      winnerId,
      bonusHits: hits,
      perPlayerPay,
      total: winTotal
    }
  } else {
    const kongPlayerId = roundInput.robbedKongFromId
    if (!kongPlayerId || !playerIds.includes(kongPlayerId) || kongPlayerId === winnerId) {
      throw new Error('robbedKongFromId is invalid for robKong')
    }
    transfer(delta, kongPlayerId, winnerId, winTotal)
    breakdown.win = {
      type: 'robKong',
      winnerId,
      kongPlayerId,
      bonusHits: hits,
      total: winTotal
    }
  }

  const updatedScores = players.map((player) => ({
    ...player,
    score: player.score + delta[player.id]
  }))

  const sumDelta = Object.keys(delta).reduce((sum, id) => sum + delta[id], 0)
  if (sumDelta !== 0) {
    throw new Error('Score integrity violated: delta is not zero-sum')
  }

  return {
    updatedScores,
    delta,
    breakdown,
    isZeroSum: true
  }
}

module.exports = {
  calculateRoundResult
}
