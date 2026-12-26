import { NextFunction, Request, Response } from 'express'
import { randomUUID } from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import BadRequestError from '../errors/bad-request-error'
import { imageFormats, MAX_FILE_SIZE, MIN_FILE_SIZE } from '../middlewares/file'
import { tempDir } from '../utils/movingFile'

export const uploadFile = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { file } = req

    if (!file || file.size <= MIN_FILE_SIZE || file.size > MAX_FILE_SIZE) {
        return next(
            new BadRequestError(
                'Размер файла должен быть больше 2 КБ и меньше 10 МБ'
            )
        )
    }

    let image: Buffer

    try {
        const input = sharp(file.buffer, {
            limitInputPixels: 4096 * 4096,
            failOn: 'warning',
        })
        const metadata = await input.metadata()

        if (
            metadata.format !== imageFormats[file.mimetype] ||
            !metadata.width ||
            !metadata.height ||
            metadata.width > 4096 ||
            metadata.height > 4096 ||
            (metadata.pages || 1) > 1
        ) {
            throw new Error('Invalid image')
        }

        image = await input.rotate().webp({ quality: 85 }).toBuffer()

        if (image.length > MAX_FILE_SIZE) {
            throw new Error('Image too large')
        }
    } catch {
        return next(new BadRequestError('Некорректное изображение'))
    }

    try {
        const fileName = `${randomUUID()}.webp`
        const originalName = path
            .basename(file.originalname.replace(/\\/g, '/'))
            .slice(0, 255)

        await mkdir(tempDir, { recursive: true })
        await writeFile(path.join(tempDir, fileName), image, { flag: 'wx' })

        return res.status(201).json({
            fileName: `/images/${fileName}`,
            originalName,
        })
    } catch (error) {
        return next(error)
    }
}
