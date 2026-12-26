import mongoose, { Document } from 'mongoose'
import { imagePathPattern } from '../utils/movingFile'

export interface IFile {
    fileName: string
    originalName: string
}

export interface IProduct extends Document {
    title: string
    image: IFile
    category: string
    description: string
    price: number | null
}

const cardsSchema = new mongoose.Schema<IProduct>(
    {
        title: {
            type: String,
            unique: true,
            required: true,
            minlength: 2,
            maxlength: 30,
        },
        image: {
            fileName: {
                type: String,
                required: true,
                match: imagePathPattern,
            },
            originalName: {
                type: String,
                required: true,
                maxlength: 255,
            },
        },
        category: {
            type: String,
            required: true,
            maxlength: 50,
        },
        description: {
            type: String,
            maxlength: 5000,
        },
        price: {
            type: Number,
            default: null,
            min: 0,
            max: 1000000000,
        },
    },
    { versionKey: false }
)

cardsSchema.index({ title: 'text' })

export default mongoose.model<IProduct>('product', cardsSchema)