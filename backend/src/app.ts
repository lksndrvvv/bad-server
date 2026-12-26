import 'dotenv/config'
import { errors } from 'celebrate'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { json, urlencoded } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'path'
import { DB_ADDRESS, PORT } from './config'
import { checkOrigin, isAllowedOrigin } from './middlewares/csrf'
import errorHandler from './middlewares/error-handler'
import serveStatic from './middlewares/serverStatic'
import routes from './routes'

const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.set('query parser', 'simple')

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }))

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) {
            return callback(null, 'http://localhost:5173')
        }

        return callback(null, isAllowedOrigin(origin))
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}))

app.use(serveStatic(path.join(__dirname, 'public')))

app.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: true,
    message: { message: 'Слишком много запросов. Повторите позже.' },
    validate: { trustProxy: false },
}))

app.use(cookieParser())
app.use(checkOrigin)
app.use(json({ limit: '100kb' }))
app.use(urlencoded({
    extended: false,
    limit: '100kb',
    parameterLimit: 100,
}))

app.use(routes)
app.use(errors())
app.use(errorHandler)

const bootstrap = async () => {
    try {
        await mongoose.connect(DB_ADDRESS)
        const server = app.listen(PORT, () => console.log('Сервер запущен'))
        server.requestTimeout = 30000
        server.headersTimeout = 15000
    } catch {
        console.error('Не удалось запустить сервер')
        process.exitCode = 1
    }
}

bootstrap()
