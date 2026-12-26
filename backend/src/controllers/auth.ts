import { createHmac } from 'crypto'
import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { Types, Error as MongooseError } from 'mongoose'
import { REFRESH_TOKEN } from '../config'
import BadRequestError from '../errors/bad-request-error'
import ConflictError from '../errors/conflict-error'
import NotFoundError from '../errors/not-found-error'
import UnauthorizedError from '../errors/unauthorized-error'
import { csrfValue } from '../middlewares/csrf'
import User from '../models/user'

const setAuthCookies = (res: Response, token: string) => {
    res.cookie(REFRESH_TOKEN.cookie.name, token, REFRESH_TOKEN.cookie.options)
    res.cookie('csrfToken', csrfValue(token), {
        ...REFRESH_TOKEN.cookie.options,
        httpOnly: false,
    })
}

const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body
        const user = await User.findUserByCredentials(email, password)
        const accessToken = user.generateAccessToken()

        setAuthCookies(res, await user.generateRefreshToken())

        return res.json({ success: true, user, accessToken })
    } catch (error) {
        return next(error)
    }
}

const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password, name } = req.body
        const user = await User.create({ email, password, name })
        const accessToken = user.generateAccessToken()

        setAuthCookies(res, await user.generateRefreshToken())

        return res.status(201).json({ success: true, user, accessToken })
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError('Некорректные данные пользователя'))
        }

        if (error instanceof Error && error.message.includes('E11000')) {
            return next(
                new ConflictError('Пользователь с таким email уже существует')
            )
        }

        return next(error)
    }
}

const consumeRefreshToken = async (req: Request) => {
    const token = req.cookies[REFRESH_TOKEN.cookie.name]
    let userId: string

    try {
        if (typeof token !== 'string') throw new Error('Invalid token')

        const payload = jwt.verify(token, REFRESH_TOKEN.secret, {
            algorithms: ['HS256'],
        })

        if (
            typeof payload === 'string' ||
            typeof payload.sub !== 'string' ||
            !Types.ObjectId.isValid(payload.sub)
        ) {
            throw new Error('Invalid token')
        }

        userId = payload.sub
    } catch {
        throw new UnauthorizedError('Необходима авторизация')
    }

    const hash = createHmac('sha256', REFRESH_TOKEN.secret)
        .update(token)
        .digest('hex')

    return User.findOneAndUpdate(
        { _id: userId, 'tokens.token': hash },
        { $pull: { tokens: { token: hash } } },
        { new: true }
    ).orFail(() => new UnauthorizedError('Необходима авторизация'))
}

const refreshAccessToken = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await consumeRefreshToken(req)
        const accessToken = user.generateAccessToken()

        setAuthCookies(res, await user.generateRefreshToken())

        return res.json({ success: true, user, accessToken })
    } catch (error) {
        return next(error)
    }
}

const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        await consumeRefreshToken(req)
    } catch (error) {
        if (!(error instanceof UnauthorizedError)) return next(error)
    }

    const { maxAge: _maxAge, ...options } = REFRESH_TOKEN.cookie.options

    res.clearCookie(REFRESH_TOKEN.cookie.name, options)
    res.clearCookie('csrfToken', { ...options, httpOnly: false })

    return res.json({ success: true })
}

const getCurrentUser = (_req: Request, res: Response) =>
    res.json({ success: true, user: res.locals.user })

const getCurrentUserRoles = (_req: Request, res: Response) =>
    res.json(res.locals.user.roles)

const updateCurrentUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, email, phone } = req.body

        const user = await User.findByIdAndUpdate(
            res.locals.user._id,
            { $set: { name, email, phone } },
            { new: true, runValidators: true }
        ).orFail(() => new NotFoundError('Пользователь не найден'))

        return res.json(user)
    } catch (error) {
        return next(error)
    }
}

export {
    getCurrentUser,
    getCurrentUserRoles,
    login,
    logout,
    refreshAccessToken,
    register,
    updateCurrentUser,
}
