import express, { NextFunction, Request, Response } from 'express'
import { lstat } from 'fs/promises'
import path from 'path'
import { imagePathPattern } from '../utils/movingFile'

export default function serveStatic(baseDir: string) {
    const staticMiddleware = express.static(baseDir, {
        dotfiles: 'deny',
        index: false,
        redirect: false,
        maxAge: '1d',
        setHeaders: (res) => {
            res.setHeader('X-Content-Type-Options', 'nosniff')
        },
    })

    return async (req: Request, res: Response, next: NextFunction) => {
        if (
            (req.method !== 'GET' && req.method !== 'HEAD') ||
            !imagePathPattern.test(req.path)
        ) {
            return next()
        }

        try {
            const filePath = path.join(
                baseDir,
                'images',
                path.basename(req.path)
            )
            const info = await lstat(filePath)

            if (!info.isFile() || info.isSymbolicLink()) {
                return next()
            }
        } catch {
            return next()
        }

        return staticMiddleware(req, res, next)
    }
}