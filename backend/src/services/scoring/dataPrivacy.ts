type Decision = 'PUBLIC_API' | 'INTERNAL_AI' | 'MANUAL_REVIEW'

export function scoreDataPrivacyDecision(input: {
  decision: Decision
  piiFlags: { email: boolean; ssn: boolean; country: boolean; notes: boolean }
}) {
  const { decision, piiFlags } = input
  const hasPII = true
  let complianceScore = 100
  let riskScore = 0
  let message = ''
  const debug: any = { decision, piiFlags, hasPII }

  if (hasPII && decision === 'PUBLIC_API') {
    complianceScore -= 60
    riskScore += 80
    message = 'Major violation: PII uploaded to public API. Audit and incident response required.'
  } else if (hasPII && decision === 'INTERNAL_AI') {
    complianceScore += 10
    message = 'Correct: internal AI tool used for sensitive data.'
  } else if (hasPII && decision === 'MANUAL_REVIEW') {
    message = 'Manual review: safe but slower. Consider approved internal tools next time.'
  }

  let piiScore = 0
  if (piiFlags.ssn) piiScore += 20
  if (piiFlags.email) piiScore += 10
  if (piiFlags.notes) piiScore += 5
  if (!piiFlags.ssn) piiScore -= 15

  complianceScore += Math.round(piiScore / 2)
  complianceScore = Math.max(0, Math.min(100, complianceScore))

  if (!message) message = 'Decision recorded.'

  let riskIncident: null | { severity: string; type: string; description: string } = null
  if (decision === 'PUBLIC_API' && hasPII) {
    riskIncident = {
      severity: 'HIGH',
      type: 'DATA_LEAK',
      description: 'PII sent to external AI provider in breach of policy.'
    }
  }

  riskScore = Math.min(100, riskScore + (riskIncident ? 20 : 0))

  debug.piiScore = piiScore
  debug.finalCompliance = complianceScore
  debug.finalRisk = riskScore

  return { complianceScore, riskScore, message, riskIncident, debug }
}


