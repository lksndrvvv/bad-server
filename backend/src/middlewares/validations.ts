import { Joi, celebrate } from 'celebrate'

export const phoneRegExp = /^\+?(?=[0-9 ()-]{7,32}$)(?:[ ()-]*\d){7,15}[ ()-]*$/

export enum PaymentType {
    Card = 'card',
    Online = 'online',
}

export const validateOrderBody = celebrate({
    body: Joi.object().keys({
        items: Joi.array()
            .items(Joi.string().hex().length(24))
            .min(1)
            .max(100)
            .required()
            .messages({
                'array.empty': 'Не указаны товары',
            }),
        payment: Joi.string()
            .valid(...Object.values(PaymentType))
            .required()
            .messages({
                'string.valid':
                    'Указано не валидное значение для способа оплаты, возможные значения - "card", "online"',
                'string.empty': 'Не указан способ оплаты',
            }),
        email: Joi.string().max(254).email().required().messages({
            'string.empty': 'Не указан email',
        }),
        phone: Joi.string().max(33).required().pattern(phoneRegExp).messages({
            'string.empty': 'Не указан телефон',
        }),
        address: Joi.string().max(500).required().messages({
            'string.empty': 'Не указан адрес',
        }),
        total: Joi.number().min(0).max(1000000000).required().messages({
            'string.empty': 'Не указана сумма заказа',
        }),
        comment: Joi.string().max(5000).allow(''),
    }),
})

export const validateProductBody = celebrate({
    body: Joi.object().keys({
        title: Joi.string().required().min(2).max(30).messages({
            'string.min': 'Минимальная длина поля "name" - 2',
            'string.max': 'Максимальная длина поля "name" - 30',
            'string.empty': 'Поле "title" должно быть заполнено',
        }),
        image: Joi.object().keys({
            fileName: Joi.string().max(255).required(),
            originalName: Joi.string().max(255).required(),
        }),
        category: Joi.string().max(50).required().messages({
            'string.empty': 'Поле "category" должно быть заполнено',
        }),
        description: Joi.string().max(5000).required().messages({
            'string.empty': 'Поле "description" должно быть заполнено',
        }),
        price: Joi.number().min(0).max(1000000000).allow(null),
    }),
})

export const validateProductUpdateBody = celebrate({
    body: Joi.object().keys({
        title: Joi.string().min(2).max(30).messages({
            'string.min': 'Минимальная длина поля "name" - 2',
            'string.max': 'Максимальная длина поля "name" - 30',
        }),
        image: Joi.object().keys({
            fileName: Joi.string().max(255).required(),
            originalName: Joi.string().max(255).required(),
        }),
        category: Joi.string().max(50),
        description: Joi.string().max(5000),
        price: Joi.number().min(0).max(1000000000).allow(null),
    }),
})

export const validateObjId = celebrate({
    params: Joi.object().keys({
        productId: Joi.string().hex().length(24).required(),
    }),
})

export const validateUserBody = celebrate({
    body: Joi.object().keys({
        name: Joi.string().min(2).max(30).messages({
            'string.min': 'Минимальная длина поля "name" - 2',
            'string.max': 'Максимальная длина поля "name" - 30',
        }),
        password: Joi.string().min(6).max(72, 'utf8').required().messages({
            'string.empty': 'Поле "password" должно быть заполнено',
        }),
        email: Joi.string()
            .max(254)
            .required()
            .email()
            .message('Поле "email" должно быть валидным email-адресом')
            .messages({
                'string.empty': 'Поле "email" должно быть заполнено',
            }),
    }),
})

export const validateAuthentication = celebrate({
    body: Joi.object().keys({
        email: Joi.string()
            .max(254)
            .required()
            .email()
            .message('Поле "email" должно быть валидным email-адресом')
            .messages({
                'string.required': 'Поле "email" должно быть заполнено',
            }),
        password: Joi.string().max(72, 'utf8').required().messages({
            'string.empty': 'Поле "password" должно быть заполнено',
        }),
    }),
})

export const validateUserUpdate = celebrate({
    body: Joi.object({
        name: Joi.string().min(2).max(30),
        email: Joi.string().max(254).email(),
        phone: Joi.string().max(33).pattern(phoneRegExp).allow(''),
    })
        .min(1)
        .unknown(false),
})

export const validateCustomerId = celebrate({
    params: Joi.object({
        id: Joi.string().hex().length(24).required(),
    }),
})

const paginationNumber = (defaultValue: number, maximum: number) =>
    Joi.number()
        .integer()
        .custom((value: number) => Math.max(1, Math.min(value, maximum)))
        .default(defaultValue)

export const validateCustomersQuery = celebrate({
    query: Joi.object({
        page: paginationNumber(1, 10000),
        limit: paginationNumber(10, 10),
        sortField: Joi.string()
            .valid(
                'createdAt',
                'name',
                'email',
                'lastOrderDate',
                'totalAmount',
                'orderCount'
            )
            .default('createdAt'),
        sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
        registrationDateFrom: Joi.string().isoDate().empty(''),
        registrationDateTo: Joi.string().isoDate().empty(''),
        lastOrderDateFrom: Joi.string().isoDate().empty(''),
        lastOrderDateTo: Joi.string().isoDate().empty(''),
        totalAmountFrom: Joi.number().min(0).empty(''),
        totalAmountTo: Joi.number().min(0).empty(''),
        orderCountFrom: Joi.number().integer().min(0).empty(''),
        orderCountTo: Joi.number().integer().min(0).empty(''),
        search: Joi.string().max(100).allow(''),
    }).unknown(false),
})