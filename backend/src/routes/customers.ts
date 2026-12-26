import { Router } from 'express'
import {
    deleteCustomer,
    getCustomerById,
    getCustomers,
    updateCustomer,
} from '../controllers/customers'
import {
    validateCustomerId,
    validateCustomersQuery,
    validateUserUpdate,
} from '../middlewares/validations'

const customerRouter = Router()

customerRouter.get('/', validateCustomersQuery, getCustomers)
customerRouter.get('/:id', validateCustomerId, getCustomerById)
customerRouter.patch(
    '/:id',
    validateCustomerId,
    validateUserUpdate,
    updateCustomer
)
customerRouter.delete('/:id', validateCustomerId, deleteCustomer)

export default customerRouter