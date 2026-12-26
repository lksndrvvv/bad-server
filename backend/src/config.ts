import { randomBytes } from 'crypto'
import { CookieOptions } from 'express'

export const { PORT = '3000' } = process.env
export const { DB_ADDRESS = 'mongodb://127.0.0.1:27017/weblarek' } = process.env

const secret = (value: string | undefined) =>
    value && value.length >= 32 ? value : randomBytes(32).toString('hex')

const accessSecret = secret(process.env.AUTH_ACCESS_TOKEN_SECRET)
const refreshSecret = secret(process.env.AUTH_REFRESH_TOKEN_SECRET)

if (accessSecret === refreshSecret) {
    throw new Error('Для токенов необходимы разные секреты')
}

export const ACCESS_TOKEN = {
    secret: accessSecret,
    expiry: '15m',
} as const

export const REFRESH_TOKEN = {
    secret: refreshSecret,
    expiry: '7d' as const,
    cookie: {
        name: 'refreshToken',
        options: {
            httpOnly: true,
            sameSite: 'strict',
            secure: process.env.AUTH_COOKIE_SECURE === 'true',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: '/',
        } as CookieOptions,
    },
}

export const ORIGIN_ALLOW = [
    'http://localhost',
    'http://127.0.0.1',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(process.env.ORIGIN_ALLOW || '').split(',').map((origin) => origin.trim())
        .filter(Boolean),
]
