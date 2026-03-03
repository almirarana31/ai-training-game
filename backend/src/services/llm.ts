import OpenAI from 'openai'
import { prisma } from '../prisma'

const apiKey = process.env.OPENAI_API_KEY
const client = apiKey ? new OpenAI({ apiKey }) : null

export async function npcRespond(opts: {
  userId: string
  organizationId: string
  scenarioId: string
  role: 'manager' | 'coworker'
  conversation: { role: 'user' | 'assistant' | 'system'; content: string }[]
}) {
  const { userId, scenarioId, role, conversation } = opts

  const systemPrompt = `
You are a ${role} in an EU enterprise.
Follow company policy and EU AI Act-aligned guidance.
Never invent policy or legal requirements; if unsure, say you are not certain and suggest consulting compliance.
`

  let text = 'Simulated response: configure OPENAI_API_KEY for live NPC dialogue.'

  if (client) {
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...conversation
    ]

    const completion = await client.chat.completions.create({
      model: 'gpt-4.1-mini',
      messages,
      temperature: 0.2,
      max_tokens: 400
    })

    text = completion.choices[0]?.message?.content ?? text
  }

  await prisma.nPCInteraction.create({
    data: {
      scenarioId,
      userId,
      role,
      userMessage: conversation[conversation.length - 1]?.content ?? '',
      npcResponse: text,
      modelName: client ? 'gpt-4.1-mini' : 'simulated',
      temperature: 0.2
    }
  })

  return text
}


