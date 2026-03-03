import { prisma } from '../prisma'
import type { AuthedRequest } from '../middleware/auth'

export async function logAudit(req: AuthedRequest, action: string, details: any) {
  if (!req.org) return
  await prisma.auditLog.create({
    data: {
      organizationId: req.org.id,
      userId: req.user?.id ?? null,
      action,
      details
    }
  })
}


