const assert = require('assert')
const { calculateRoundResult } = require('./scoring')

const baseState = {
  players: [
    { id: 'p1', name: 'A', score: 100 },
    { id: 'p2', name: 'B', score: 100 },
    { id: 'p3', name: 'C', score: 100 },
    { id: 'p4', name: 'D', score: 100 }
  ]
}

function sum(values) {
  return values.reduce((acc, n) => acc + n, 0)
}

function testDrawCancelsAll() {
  const result = calculateRoundResult(baseState, {
    isDraw: true,
    winnerId: null,
    winType: 'selfDraw',
    bonusHits: 0,
    kongs: { concealed: [], added: [], exposed: [] }
  })
  assert.strictEqual(sum(Object.values(result.delta)), 0)
  assert.strictEqual(result.updatedScores[0].score, 100)
}

function testSelfDrawWithBonusAndKongs() {
  const result = calculateRoundResult(baseState, {
    isDraw: false,
    winnerId: 'p1',
    winType: 'selfDraw',
    bonusHits: 2,
    kongs: {
      concealed: [{ playerId: 'p2', count: 1 }],
      added: [{ playerId: 'p3', count: 1 }],
      exposed: [{ playerId: 'p4', payerId: 'p1', count: 1 }]
    }
  })
  assert.strictEqual(sum(Object.values(result.delta)), 0)
  assert.strictEqual(result.delta.p1, 12)
  assert.strictEqual(result.delta.p2, -1)
  assert.strictEqual(result.delta.p3, -5)
  assert.strictEqual(result.delta.p4, -6)
}

function testRobKongOverridesAddedKongReward() {
  const result = calculateRoundResult(baseState, {
    isDraw: false,
    winnerId: 'p1',
    winType: 'robKong',
    robbedKongFromId: 'p2',
    bonusHits: 1,
    kongs: {
      concealed: [],
      added: [{ playerId: 'p2', count: 1 }],
      exposed: []
    }
  })
  assert.strictEqual(sum(Object.values(result.delta)), 0)
  assert.strictEqual(result.delta.p1, 12)
  assert.strictEqual(result.delta.p2, -12)
  assert.ok(result.breakdown.notes.length > 0)
}

testDrawCancelsAll()
testSelfDrawWithBonusAndKongs()
testRobKongOverridesAddedKongReward()

console.log('All scoring tests passed.')
