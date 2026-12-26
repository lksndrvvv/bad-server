import { NextFunction, Request, Response } from 'express'
import { Error as MongooseError } from 'mongoose'
import BadRequestError from '../errors/bad-request-error'
import ConflictError from '../errors/conflict-error'
import NotFoundError from '../errors/not-found-error'
import Product from '../models/product'
import movingFile, { removeImage } from '../utils/movingFile'

const paginationNumber = (value: unknown, fallback: number, maximum: number) => {
    if (value === undefined) return fallback

    if (
        typeof value !== 'string' ||
        !Number.isSafeInteger(Number(value))
    ) {
        throw new BadRequestError('Некорректные параметры пагинации')
    }

    return Math.max(1, Math.min(Number(value), maximum))
}

const handleProductError = (error: unknown, next: NextFunction) => {
    if (
        error instanceof MongooseError.ValidationError ||
        error instanceof MongooseError.CastError
    ) {
        return next(new BadRequestError('Некорректные данные товара'))
    }

    if (error instanceof Error && error.message.includes('E11000')) {
        return next(new ConflictError('Товар с таким заголовком уже существует'))
    }

    return next(error)
}

const removeUnusedImage = async (fileName: string) => {
    try {
        const used = await Product.exists({ 'image.fileName': fileName })

        if (!used) await removeImage(fileName)
    } catch {
        // При ошибке проверки оставляем файл.
    }
}

const getProducts = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const page = paginationNumber(req.query.page, 1, 10000)
        const limit = paginationNumber(req.query.limit, 5, 50)

        const [products, totalProducts] = await Promise.all([
            Product.find({})
                .sort({ _id: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .maxTimeMS(3000),
            Product.countDocuments({}).maxTimeMS(3000),
        ])

        return res.json({
            items: products,
            pagination: {
                totalProducts,
                totalPages: Math.ceil(totalProducts / limit),
                currentPage: page,
                pageSize: limit,
            },
        })
    } catch (error) {
        return next(error)
    }
}

const createProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    let movedFile: string | undefined

    try {
        const { description, category, price, title, image } = req.body

        if (!image) {
            throw new BadRequestError('Не указано изображение товара')
        }

        await movingFile(image.fileName)
        movedFile = image.fileName

        const product = await Product.create({
            description,
            category,
            price,
            title,
            image,
        })

        return res.status(201).json(product)
    } catch (error) {
        if (movedFile) await removeUnusedImage(movedFile)

        return handleProductError(error, next)
    }
}

const updateProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    let movedFile: string | undefined

    try {
        const product = await Product.findById(req.params.productId).orFail(
            () => new NotFoundError('Нет товара по заданному id')
        )

        const oldImage = product.image.fileName
        const { title, description, category, price, image } = req.body

        if (title !== undefined) product.title = title
        if (description !== undefined) product.description = description
        if (category !== undefined) product.category = category
        if (price !== undefined) product.price = price

        if (image) {
            await movingFile(image.fileName)
            movedFile = image.fileName
            product.image = image
        }

        await product.save()

        if (movedFile && oldImage !== movedFile) {
            await removeUnusedImage(oldImage)
        }

        return res.json(product)
    } catch (error) {
        if (movedFile) await removeUnusedImage(movedFile)

        return handleProductError(error, next)
    }
}

const deleteProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const product = await Product.findByIdAndDelete(
            req.params.productId
        ).orFail(() => new NotFoundError('Нет товара по заданному id'))

        await removeUnusedImage(product.image.fileName)

        return res.json(product)
    } catch (error) {
        return handleProductError(error, next)
    }
}

export { createProduct, deleteProduct, getProducts, updateProduct }