import { ErrorRequestHandler } from 'express'

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err)

    const code = err.statusCode || err.status
    const statusCode = Number.isInteger(code) && code >= 400 && code <= 599
        ? code
        : 500

    let message = 'На сервере произошла ошибка'

    if (statusCode === 413) {
        message = 'Превышен допустимый размер запроса'
    } else if (statusCode === 400 && err.type) {
        message = 'Некорректный запрос'
    } else if (statusCode < 500) {
        message = err.message || 'Ошибка запроса'
    }

    return res.status(statusCode).json({ message })
}

export default errorHandler
