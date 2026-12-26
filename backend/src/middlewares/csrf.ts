import { createHmac, timingSafeEqual } from 'crypto'
import { NextFunction, Request, Response } from 'express'
import { ORIGIN_ALLOW, REFRESH_TOKEN } from '../config'
import ForbiddenError from '../errors/forbidden-error'

export const csrfValue = (refreshToken: string) =>
    createHmac('sha256', REFRESH_TOKEN.secret)
        .update(`csrf:${refreshToken}`)
        .digest('hex')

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
    const token = req.cookies[REFRESH_TOKEN.cookie.name]
    const header = req.get('X-CSRF-Token')

    if (typeof token !== 'string' || !header || !/^[a-f0-9]{64}$/.test(header)) {
        return next(new ForbiddenError('Невалидный CSRF-токен'))
    }

    const expected = csrfValue(token)

    if (!timingSafeEqual(Buffer.from(header), Buffer.from(expected))) {
        return next(new ForbiddenError('Невалидный CSRF-токен'))
    }

    return next()
}
