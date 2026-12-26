import { lstat, mkdir, rename, unlink } from 'fs/promises'
import path from 'path'
import BadRequestError from '../errors/bad-request-error'

export const publicDir = path.resolve(__dirname, '../public')
export const imagesDir = path.join(publicDir, 'images')
export const tempDir = path.join(publicDir, 'temp')

export const imagePathPattern = /^\/images\/[A-Za-z0-9_-]+\.(?:png|jpe?g|gif|webp)$/i

const uploadPathPattern = /^\/images\/[a-f0-9-]{36}\.webp$/

async function movingFile(imagePath: string) {
    if (!uploadPathPattern.test(imagePath)) {
        throw new BadRequestError('Некорректный путь к изображению')
    }

    const fileName = path.basename(imagePath)
    const source = path.join(tempDir, fileName)
    const destination = path.join(imagesDir, fileName)

    try {
        const info = await lstat(source)

        if (!info.isFile() || info.isSymbolicLink()) {
            throw new Error('Invalid file')
        }

        await mkdir(imagesDir, { recursive: true })
        await rename(source, destination)
    } catch {
        throw new BadRequestError('Загруженное изображение не найдено')
    }
}

export async function removeImage(imagePath: string) {
    if (!imagePathPattern.test(imagePath)) return

    try {
        await unlink(path.join(imagesDir, path.basename(imagePath)))
    } catch {
        // Отсутствующий файл не мешает удалению записи товара.
    }
}

export default movingFile