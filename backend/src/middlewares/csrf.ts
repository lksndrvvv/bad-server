import { createHmac, randomBytes, timingSafeEqual } from 'crypto'
import { NextFunction, Request, Response } from 'express'
import { ORIGIN_ALLOW, REFRESH_TOKEN } from '../config'
import ForbiddenError from '../errors/forbidden-error'

const CSRF_COOKIE = '_csrf'
const TOKEN_PATTERN = /^[a-f0-9]{64}$/

const csrfValue = (session: string) =>
    createHmac('sha256', REFRESH_TOKEN.secret)
        .update(`csrf-session:${session}`)
        .digest('hex')

const isValidToken = (value: unknown): value is string =>
    typeof value === 'string' && TOKEN_PATTERN.test(value)

export const getCsrfToken = (req: Request, res: Response) => {
    const current = req.cookies[CSRF_COOKIE]
    const session = isValidToken(current)
        ? current
        : randomBytes(32).toString('hex')

    res.cookie(CSRF_COOKIE, session, REFRESH_TOKEN.cookie.options)
    res.set('Cache-Control', 'no-store')
    return res.json({ csrfToken: csrfValue(session) })
}

export const isAllowedOrigin = (origin: string) => ORIGIN_ALLOW.includes(origin)

export const checkOrigin = (req: Request, _res: Response, next: NextFunction) => {
    const origin = req.get('Origin')

    if (
        (origin && !isAllowedOrigin(origin)) ||
        req.get('Sec-Fetch-Site') === 'cross-site'
    ) {
        return next(new ForbiddenError('Недопустимый источник запроса'))
    }

    return next()
}

export const requireCsrf = (req: Request, _res: Response, next: NextFunction) => {
    const session = req.cookies[CSRF_COOKIE]
    const header = req.get('X-CSRF-Token')

    if (!isValidToken(session) || !isValidToken(header)) {
        return next(new ForbiddenError('Невалидный CSRF-токен'))
    }

    const expected = csrfValue(session)

    if (!timingSafeEqual(Buffer.from(header, 'hex'), Buffer.from(expected, 'hex'))) {
        return next(new ForbiddenError('Невалидный CSRF-токен'))
    }

    return next()
}