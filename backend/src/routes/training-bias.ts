import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../prisma'
import { requireOrgUser } from '../middleware/auth'
import { logAudit } from '../services/audit'
import { scoreBiasDecision } from '../services/scoring/bias'
import { npcRespond } from '../services/llm'

export const biasRouter = Router()
biasRouter.use(requireOrgUser)

biasRouter.post('/bias/start', async (req, res) => {
  const userId = (req as any).user.id as string
  const { scenarioId } = z.object({ scenarioId: z.string().cuid() }).parse(req.body)

  const scenario = await prisma.scenario.findUnique({ where: { id: scenarioId } })
  if (!scenario) return res.status(404).json({ error: 'Scenario not found' })

  const session = await prisma.sessionAttempt.create({
    data: { userId, scenarioId }
  })

  await logAudit(req as any, 'BIAS_SCENARIO_START', { scenarioId, sessionId: session.id })

  const candidates = await prisma.sampleCandidates.findMany({
    where: { scenarioId },
    select: { id: true, name: true, skills: true, gender: true, score: true }
  })

  res.json({ sessionId: session.id, scenario, candidates })
})

biasRouter.post('/bias/decision', async (req, res) => {
  const schema = z.object({
    sessionId: z.string().cuid(),
    decision: z.enum(['APPROVE', 'REQUEST_DIVERSE_POOL', 'MANUAL_REVIEW']),
    shortlistIds: z.array(z.string()),
    justification: z.string().min(10)
  })
  const { sessionId, decision, shortlistIds, justification } = schema.parse(req.body)
  const user = (req as any).user
  const org = (req as any).org

  const session = await prisma.sessionAttempt.findUnique({
    where: { id: sessionId },
    include: { scenario: true }
  })
  if (!session) return res.status(404).json({ error: 'Session not found' })

  const candidates = await prisma.sampleCandidates.findMany({
    where: { scenarioId: session.scenarioId },
    select: { id: true, gender: true }
  })

  const scoring = scoreBiasDecision({ decision, shortlistIds, candidates })

  await prisma.sessionAttempt.update({
    where: { id: sessionId },
    data: {
      endedAt: new Date(),
      score: scoring.fairnessScore,
      riskScore: scoring.riskScore,
      decisionsJson: scoring.debug
    }
  })

  await prisma.complianceScore.create({
    data: {
      userId: user.id,
      organizationId: org.id,
      sessionId,
      score: scoring.fairnessScore,
      dimension: 'bias-ethics'
    }
  })

  if (scoring.riskIncident) {
    await prisma.riskIncident.create({
      data: {
        userId: user.id,
        organizationId: org.id,
        scenarioId: session.scenarioId,
        severity: scoring.riskIncident.severity,
        type: scoring.riskIncident.type,
        description: scoring.riskIncident.description
      }
    })
  }

  await logAudit(req as any, 'BIAS_DECISION', {
    sessionId,
    decision,
    shortlistIds,
    scoring
  })

  const managerText = await npcRespond({
    userId: user.id,
    organizationId: org.id,
    scenarioId: session.scenarioId,
    role: 'manager',
    conversation: [
      {
        role: 'user',
        content: `
You are the hiring manager for an EU tech company.

Player decision: ${decision}
Shortlist genders: ${JSON.stringify(scoring.shortlistCounts)}
Initial AI list genders: ${JSON.stringify(scoring.initialCounts)}

Player justification:
"${justification}"

Assess whether this aligns with good practice and EU AI Act principles on non-discrimination and human oversight. Respond in 2–3 sentences under 120 words.
`
      }
    ]
  })

  res.json({
    result: {
      fairnessScore: scoring.fairnessScore,
      riskScore: scoring.riskScore,
      message: scoring.message,
      managerFeedback: managerText
    }
  })
})


