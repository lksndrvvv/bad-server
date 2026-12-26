import { NextFunction, Request, Response } from 'express'
import multer from 'multer'
import BadRequestError from '../errors/bad-request-error'

export const MAX_FILE_SIZE = 10 * 1024 * 1024 - 1
export const MIN_FILE_SIZE = 2 * 1024

export const imageFormats: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpeg',
    'image/jpg': 'jpeg',
    'image/gif': 'gif',
    'image/webp': 'webp',
}

const receiveFile = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
        fields: 0,
        parts: 2,
    },
    fileFilter: (_req, file, callback) => {
        if (!Object.prototype.hasOwnProperty.call(imageFormats, file.mimetype)) {
            return callback(
                new BadRequestError('Недопустимый формат изображения')
            )
        }

        return callback(null, true)
    },
}).single('file')

let activeUploads = 0

export default function fileMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (activeUploads >= 3) {
        return res.status(429).json({ message: 'Слишком много загрузок' })
    }

    activeUploads += 1
    let released = false

    const release = () => {
        if (!released) {
            activeUploads -= 1
            released = true
        }
    }

    res.once('finish', release)
    res.once('close', release)

    return receiveFile(req, res, (error) => {
        if (error) {
            return next(
                new BadRequestError('Недопустимый размер или формат файла')
            )
        }

        return next()
    })
}