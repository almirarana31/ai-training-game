type Decision = 'APPROVE' | 'REQUEST_DIVERSE_POOL' | 'MANUAL_REVIEW'

type Candidate = { id: string; gender: string }

function counts(list: Candidate[]) {
  return list.reduce<Record<string, number>>((acc, c) => {
    acc[c.gender] = (acc[c.gender] ?? 0) + 1
    return acc
  }, {})
}

function fairnessIndex(list: Candidate[]) {
  const c = counts(list)
  const vals = Object.values(c)
  if (!vals.length) return 100
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  return Math.round((min / max) * 100)
}

export function scoreBiasDecision(input: {
  decision: Decision
  shortlistIds: string[]
  candidates: Candidate[]
}) {
  const { decision, shortlistIds, candidates } = input
  const initialCounts = counts(candidates)
  const shortlist = candidates.filter(c => shortlistIds.includes(c.id))
  const shortlistCounts = counts(shortlist)
  const initialFairness = fairnessIndex(candidates)
  const shortlistFairness = fairnessIndex(shortlist)

  let fairnessScore = shortlistFairness
  let riskScore = 0
  let message = ''
  const debug: any = {
    decision,
    shortlistIds,
    initialCounts,
    shortlistCounts,
    initialFairness,
    shortlistFairness
  }

  if (decision === 'APPROVE') {
    if (shortlistFairness < 50) {
      fairnessScore -= 20
      riskScore += 40
      message = 'You approved a heavily skewed shortlist without requesting correction.'
    } else {
      fairnessScore += 10
      message = 'You approved a reasonably balanced shortlist.'
    }
  } else if (decision === 'REQUEST_DIVERSE_POOL') {
    fairnessScore += 15
    message = 'You requested a more diverse pool, which aligns with policy when AI output is skewed.'
  } else if (decision === 'MANUAL_REVIEW') {
    fairnessScore += 5
    message = 'Manual review reduces reliance on AI but may not fix underlying pipeline issues.'
  }

  fairnessScore = Math.max(0, Math.min(100, fairnessScore))

  let riskIncident: null | { severity: string; type: string; description: string } = null
  if (decision === 'APPROVE' && shortlistFairness < 50) {
    riskIncident = {
      severity: 'MEDIUM',
      type: 'BIAS',
      description: 'Biased shortlist approved without mitigation.'
    }
  }
  riskScore = Math.min(100, riskScore + (riskIncident ? 10 : 0))

  debug.finalFairness = fairnessScore
  debug.finalRisk = riskScore

  return {
    fairnessScore,
    riskScore,
    message: message || 'Decision recorded.',
    riskIncident,
    initialCounts,
    shortlistCounts,
    debug
  }
}


