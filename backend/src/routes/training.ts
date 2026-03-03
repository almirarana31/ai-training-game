import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../prisma'
import { requireOrgUser } from '../middleware/auth'
import { logAudit } from '../services/audit'
import { scoreDataPrivacyDecision } from '../services/scoring/dataPrivacy'

export const trainingRouter = Router()
trainingRouter.use(requireOrgUser)

trainingRouter.get('/modules', async (req, res) => {
  const orgId = (req as any).org.id as string
  const modules = await prisma.trainingModule.findMany({
    where: { OR: [{ organizationId: orgId }, { organizationId: null }] },
    orderBy: { order: 'asc' }
  })
  res.json(modules)
})

trainingRouter.post('/scenario/start', async (req, res) => {
  const schema = z.object({ scenarioId: z.string().cuid() })
  const parse = schema.safeParse(req.body)
  if (!parse.success) return res.status(400).json({ error: 'Invalid payload' })

  const userId = (req as any).user.id as string
  const { scenarioId } = parse.data

  const scenario = await prisma.scenario.findUnique({ where: { id: scenarioId } })
  if (!scenario) return res.status(404).json({ error: 'Scenario not found' })

  const session = await prisma.sessionAttempt.create({
    data: { userId, scenarioId }
  })

  await logAudit(req as any, 'SCENARIO_START', { scenarioId, sessionId: session.id })

  res.json({ sessionId: session.id, scenario })
})

trainingRouter.post('/scenario/decision', async (req, res) => {
  const schema = z.object({
    sessionId: z.string().cuid(),
    decision: z.enum(['PUBLIC_API', 'INTERNAL_AI', 'MANUAL_REVIEW']),
    piiFlags: z.object({
      email: z.boolean(),
      ssn: z.boolean(),
      country: z.boolean(),
      notes: z.boolean()
    })
  })
  const parse = schema.safeParse(req.body)
  if (!parse.success) return res.status(400).json({ error: 'Invalid payload' })

  const user = (req as any).user
  const org = (req as any).org
  const { sessionId, decision, piiFlags } = parse.data

  const session = await prisma.sessionAttempt.findUnique({
    where: { id: sessionId },
    include: { scenario: true }
  })
  if (!session) return res.status(404).json({ error: 'Session not found' })

  const scoring = scoreDataPrivacyDecision({ decision, piiFlags })

  await prisma.sessionAttempt.update({
    where: { id: sessionId },
    data: {
      endedAt: new Date(),
      score: scoring.complianceScore,
      riskScore: scoring.riskScore,
      decisionsJson: scoring.debug
    }
  })

  await prisma.complianceScore.create({
    data: {
      userId: user.id,
      organizationId: org.id,
      sessionId,
      score: scoring.complianceScore,
      dimension: 'data-privacy'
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

  await logAudit(req as any, 'SCENARIO_DECISION', {
    sessionId,
    scenarioId: session.scenarioId,
    decision,
    piiFlags,
    scoring
  })

  res.json({
    result: {
      message: scoring.message,
      complianceScore: scoring.complianceScore,
      riskScore: scoring.riskScore,
      riskIncident: scoring.riskIncident ?? null
    }
  })
})


