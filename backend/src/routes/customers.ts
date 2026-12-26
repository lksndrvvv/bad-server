import { Router } from 'express'
import {
    deleteCustomer,
    getCustomerById,
    getCustomers,
    updateCustomer,
} from '../controllers/customers'

const customerRouter = Router()

customerRouter.get('/', getCustomers)
customerRouter.get('/:id', getCustomerById)
customerRouter.patch('/:id', updateCustomer)
customerRouter.delete('/:id', deleteCustomer)

export default customerRouter