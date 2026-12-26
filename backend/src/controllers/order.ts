import { NextFunction, Request, Response } from 'express'
import { Types } from 'mongoose'
import validator from 'validator'
import BadRequestError from '../errors/bad-request-error'
import NotFoundError from '../errors/not-found-error'
import Order from '../models/order'
import Product from '../models/product'
import escapeRegExp from '../utils/escapeRegExp'

type OrderFilters = {
    customer?: Types.ObjectId
    status?: string
    createdAt?: { $gte?: Date; $lte?: Date }
    totalAmount?: { $gte?: number; $lte?: number }
    $or?: Array<
        { products: { $in: Types.ObjectId[] } } | { orderNumber: number }
    >
}

const listOrders = async (
    req: Request,
    res: Response,
    customer?: Types.ObjectId
) => {
    const {
        page = 1,
        limit = 10,
        sortField = 'createdAt',
        sortOrder = 'desc',
        status,
        totalAmountFrom,
        totalAmountTo,
        orderDateFrom,
        orderDateTo,
        search,
    } = req.query

    const filters: OrderFilters = {}

    if (customer) filters.customer = customer
    if (status) filters.status = String(status)

    if (totalAmountFrom !== undefined) {
        filters.totalAmount = { $gte: Number(totalAmountFrom) }
    }
    if (totalAmountTo !== undefined) {
        filters.totalAmount = {
            ...filters.totalAmount,
            $lte: Number(totalAmountTo),
        }
    }

    if (orderDateFrom) {
        filters.createdAt = { $gte: new Date(String(orderDateFrom)) }
    }
    if (orderDateTo) {
        const endOfDay = new Date(String(orderDateTo))
        endOfDay.setHours(23, 59, 59, 999)
        filters.createdAt = { ...filters.createdAt, $lte: endOfDay }
    }

    if (search) {
        const searchRegex = new RegExp(escapeRegExp(String(search)), 'i')

        const productIds = await Product.distinct('_id', {
            title: searchRegex,
        }).maxTimeMS(3000)

        filters.$or = [{ products: { $in: productIds } }]
        const number = Number(search)

        if (Number.isSafeInteger(number) && number > 0) {
            filters.$or.push({ orderNumber: number })
        }
    }

    const pageSize = Number(limit)
    const currentPage = Number(page)
    const direction = sortOrder === 'asc' ? 1 : -1

    const sort: Record<string, 1 | -1> = {
        [String(sortField)]: direction,
        _id: direction,
    }

    const [orders, totalOrders] = await Promise.all([
        Order.find(filters)
            .sort(sort)
            .skip((currentPage - 1) * pageSize)
            .limit(pageSize)
            .maxTimeMS(3000)
            .populate(['customer', 'products']),
        Order.countDocuments(filters).maxTimeMS(3000),
    ])

    return res.status(200).json({
        orders,
        pagination: {
            totalOrders,
            totalPages: Math.ceil(totalOrders / pageSize),
            currentPage,
            pageSize,
        },
    })
}

export const getOrders = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        return await listOrders(req, res)
    } catch (error) {
        return next(error)
    }
}

export const getOrdersCurrentUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        return await listOrders(req, res, res.locals.user._id)
    } catch (error) {
        return next(error)
    }
}

export const getOrderByNumber = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const order = await Order.findOne({
            orderNumber: Number(req.params.orderNumber),
        })
            .populate(['customer', 'products'])
            .orFail(() => new NotFoundError('Заказ не найден'))

        return res.status(200).json(order)
    } catch (error) {
        return next(error)
    }
}

export const getOrderCurrentUserByNumber = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const order = await Order.findOne({
            orderNumber: Number(req.params.orderNumber),
            customer: res.locals.user._id,
        })
            .populate(['customer', 'products'])
            .orFail(() => new NotFoundError('Заказ не найден'))

        return res.status(200).json(order)
    } catch (error) {
        return next(error)
    }
}

export const createOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { address, payment, phone, total, email, comment = '' } = req.body
        const { items }: { items: string[] } = req.body

        const products = await Product.find({
            _id: { $in: items },
        }).maxTimeMS(3000)

        const productsById = new Map(
            products.map((product) => [product._id.toString(), product])
        )

        const totalBasket = items.reduce((sum, id) => {
            const product = productsById.get(id.toLowerCase())

            if (!product || product.price === null) {
                throw new BadRequestError('Товар отсутствует или не продается')
            }

            return sum + product.price
        }, 0)

        if (totalBasket !== total) {
            throw new BadRequestError('Неверная сумма заказа')
        }

        const order = new Order({
            totalAmount: totalBasket,
            products: items,
            payment,
            phone,
            email,
            comment: validator.escape(comment),
            customer: res.locals.user._id,
            deliveryAddress: address,
        })

        await order.save()
        await order.populate(['customer', 'products'])

        return res.status(200).json(order)
    } catch (error) {
        return next(error)
    }
}

export const updateOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const updatedOrder = await Order.findOneAndUpdate(
            { orderNumber: Number(req.params.orderNumber) },
            { $set: { status: req.body.status } },
            { new: true, runValidators: true }
        )
            .orFail(() => new NotFoundError('Заказ не найден'))
            .populate(['customer', 'products'])

        return res.status(200).json(updatedOrder)
    } catch (error) {
        return next(error)
    }
}

export const deleteOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedOrder = await Order.findByIdAndDelete(req.params.id)
            .orFail(() => new NotFoundError('Заказ не найден'))
            .populate(['customer', 'products'])

        return res.status(200).json(deletedOrder)
    } catch (error) {
        return next(error)
    }
}