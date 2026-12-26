import { FILTER_ORDER_MAP } from '@constants'
import { OrderDataFromServer } from '@slices/orders/type'
import { format } from 'date-fns'
import { PaymentType, PaymentTypeMap } from '../components/order/helpers/types'

const commentEntities: Record<string, string> = {
    '&amp;': '&',
    '&quot;': '"',
    '&#x27;': "'",
    '&lt;': '<',
    '&gt;': '>',
    '&#x2F;': '/',
    '&#x5C;': '\\',
    '&#96;': '`',
}

const decodeComment = (comment: string) =>
    comment.replace(
        /&(?:amp|quot|lt|gt|#x27|#x2F|#x5C|#96);/g,
        (entity) => commentEntities[entity] ?? entity
    )

export function adapterOrderFromServer(orderInfo: OrderDataFromServer) {
    return {
        key: orderInfo._id,
        orderNumber: orderInfo.orderNumber,
        orderDate: format(new Date(orderInfo.createdAt), 'dd.MM.yyyy'),
        customer: orderInfo.customer?.name || 'Покупатель удалён',
        customerId: orderInfo.customer?.id,
        comment: decodeComment(orderInfo.comment || ''),
        status: FILTER_ORDER_MAP[orderInfo.status],
        totalAmount: `${orderInfo.totalAmount} синапсов`,
        productNames: orderInfo.products.map((product) => product.title),
        payment: PaymentTypeMap[orderInfo.payment as PaymentType],
        deliveryAddress: orderInfo.deliveryAddress,
    }
}