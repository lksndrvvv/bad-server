import { NextFunction, Request, Response, Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import {
    getCurrentUser,
    getCurrentUserRoles,
    login,
    logout,
    refreshAccessToken,
    register,
    updateCurrentUser,
} from '../controllers/auth'
import BadRequestError from '../errors/bad-request-error'
import auth from '../middlewares/auth'
import { getCsrfToken, requireCsrf } from '../middlewares/csrf'
import {
    validateAuthentication,
    validateUserBody,
    validateUserUpdate,
} from '../middlewares/validations'

const authRouter = Router()

const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: true,
    message: { message: 'Слишком много попыток авторизации' },
})

const requireJson = (req: Request, _res: Response, next: NextFunction) => {
    if (!req.is('application/json')) {
        return next(new BadRequestError('Требуется JSON'))
    }
    return next()
}

authRouter.get('/csrf-token', getCsrfToken)
authRouter.get('/user', auth, getCurrentUser)
authRouter.patch('/me', auth, validateUserUpdate, updateCurrentUser)
authRouter.get('/user/roles', auth, getCurrentUserRoles)
authRouter.post('/login', authLimiter, requireJson, requireCsrf, validateAuthentication, login)
authRouter.post('/token', requireCsrf, refreshAccessToken)
authRouter.post('/logout', requireCsrf, logout)
authRouter.post('/register', authLimiter, requireJson, requireCsrf, validateUserBody, register)

export default authRouter