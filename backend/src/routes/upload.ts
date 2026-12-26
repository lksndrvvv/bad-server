import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import fileMiddleware from '../middlewares/file'

const uploadRouter = Router()

uploadRouter.post('/', fileMiddleware, uploadFile)

export default uploadRouter