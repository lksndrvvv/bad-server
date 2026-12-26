import { Joi, celebrate } from 'celebrate'
import { Router } from 'express'
import {
    createOrder,
    deleteOrder,
    getOrderByNumber,
    getOrderCurrentUserByNumber,
    getOrders,
    getOrdersCurrentUser,
    updateOrder,
} from '../controllers/order'
import { roleGuardMiddleware } from '../middlewares/auth'
import { validateOrderBody } from '../middlewares/validations'
import { StatusType } from '../models/order'
import { Role } from '../models/user'

const orderRouter = Router()

const paginationNumber = (defaultValue: number, maximum: number) =>
    Joi.number()
        .integer()
        .custom((value: number) => Math.max(1, Math.min(value, maximum)))
        .default(defaultValue)

const validateOrderQuery = (defaultLimit: number) =>
    celebrate({
        query: Joi.object({
            page: paginationNumber(1, 10000),
            limit: paginationNumber(defaultLimit, 50),
            sortField: Joi.string()
                .valid('createdAt', 'orderNumber', 'status', 'totalAmount')
                .default('createdAt'),
            sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
            status: Joi.string().valid(...Object.values(StatusType)).empty(''),
            orderDateFrom: Joi.string().isoDate().empty(''),
            orderDateTo: Joi.string().isoDate().empty(''),
            totalAmountFrom: Joi.number().min(0).empty(''),
            totalAmountTo: Joi.number().min(0).empty(''),
            search: Joi.string().max(100).allow(''),
        }).unknown(false),
    })

const validateOrderNumber = celebrate({
    params: Joi.object({
        orderNumber: Joi.number().integer().positive().required(),
    }),
})

const validateStatus = celebrate({
    body: Joi.object({
        status: Joi.string().valid(...Object.values(StatusType)).required(),
    }).unknown(false),
})

const validateOrderId = celebrate({
    params: Joi.object({
        id: Joi.string().hex().length(24).required(),
    }),
})

orderRouter.post('/', validateOrderBody, createOrder)

orderRouter.get(
    '/all',
    roleGuardMiddleware(Role.Admin),
    validateOrderQuery(10),
    getOrders
)

orderRouter.get('/all/me', validateOrderQuery(5), getOrdersCurrentUser)

orderRouter.get(
    '/:orderNumber',
    roleGuardMiddleware(Role.Admin),
    validateOrderNumber,
    getOrderByNumber
)

orderRouter.get(
    '/me/:orderNumber',
    validateOrderNumber,
    getOrderCurrentUserByNumber
)

orderRouter.patch(
    '/:orderNumber',
    roleGuardMiddleware(Role.Admin),
    validateOrderNumber,
    validateStatus,
    updateOrder
)

orderRouter.delete(
    '/:id',
    roleGuardMiddleware(Role.Admin),
    validateOrderId,
    deleteOrder
)

export default orderRouter