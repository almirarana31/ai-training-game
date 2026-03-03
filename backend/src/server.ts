import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { requireAuth, attachOrg } from './middleware/auth'
import { trainingRouter } from './routes/training'
import { biasRouter } from './routes/training-bias'

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: process.env.WEB_ORIGIN || 'http://localhost:5173',
    credentials: false
  })
)
app.use(express.json())
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200
  })
)

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

// attach auth context
app.use(requireAuth, attachOrg)

app.use('/training', trainingRouter)
app.use('/training', biasRouter)

const port = process.env.PORT || 4000
app.listen(port, () => {
  console.log(`Backend API listening on port ${port}`)
})


