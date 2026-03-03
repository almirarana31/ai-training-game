import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../prisma'

export interface AuthedRequest extends Request {
  user?: {
    id: string
    email: string
    role: string
    organizationId: string
  }
  org?: {
    id: string
    name: string
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' })
  }
  const token = header.slice('Bearer '.length)
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret') as any
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      organizationId: payload.organizationId
    }
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' })
  }
  next()
}

export async function attachOrg(req: AuthedRequest, _res: Response, next: NextFunction) {
  if (!req.user) return next()
  const org = await prisma.organization.findUnique({ where: { id: req.user.organizationId } })
  if (org) {
    req.org = { id: org.id, name: org.name }
  }
  next()
}

export function requireOrgUser(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || !req.org) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  next()
}


