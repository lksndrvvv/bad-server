import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { Types } from 'mongoose'
import { ACCESS_TOKEN, REFRESH_TOKEN } from '../config'
import ForbiddenError from '../errors/forbidden-error'
import UnauthorizedError from '../errors/unauthorized-error'
import UserModel, { Role } from '../models/user'
import { requireCsrf } from './csrf'

const auth = async (req: Request, res: Response, next: NextFunction) => {
    const authorization = req.get('Authorization')

    if (!authorization?.startsWith('Bearer ')) {
        return next(new UnauthorizedError('Необходима авторизация'))
    }

    try {
        const token = authorization.slice(7)

        const payload = jwt.verify(token, ACCESS_TOKEN.secret, {
            algorithms: ['HS256'],
        })

        if (
            typeof payload === 'string' ||
            typeof payload.sub !== 'string' ||
            !Types.ObjectId.isValid(payload.sub)
        ) {
            return next(new UnauthorizedError('Невалидный токен'))
        }

        const user = await UserModel.findById(payload.sub)
            .select('-tokens -password')

        if (!user) {
            return next(new UnauthorizedError('Необходима авторизация'))
        }

        res.locals.user = user

        if (
            !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
            req.cookies[REFRESH_TOKEN.cookie.name] &&
            (req.get('Origin') || req.get('Sec-Fetch-Site'))
        ) {
            return requireCsrf(req, res, next)
        }

        return next()
    } catch {
        return next(new UnauthorizedError('Необходима авторизация'))
    }
}

export function roleGuardMiddleware(...roles: Role[]) {
    return (_req: Request, res: Response, next: NextFunction) => {
        if (!res.locals.user) {
            return next(new UnauthorizedError('Необходима авторизация'))
        }

        if (!roles.some((role) => res.locals.user.roles.includes(role))) {
            return next(new ForbiddenError('Доступ запрещен'))
        }

        return next()
    }
}

export default auth
