import { createProduct as createProductService, deleteProduct as deleteProductService, getProduct as getProductService, listProducts as listProductsService, updateProduct as updateProductService } from '../services/products.service.js'
import { successResponse } from '../utils/apiResponse.js'

export async function listProducts(request, response) {
  const products = await listProductsService(request.authUser)
  return successResponse(response, 200, { products })
}

export async function getProduct(request, response) {
  const product = await getProductService(request.validatedParams.id, request.authUser)
  return successResponse(response, 200, { product })
}

export async function createProduct(request, response) {
  const product = await createProductService(request.validatedBody, request.authUser)
  return successResponse(response, 201, { product }, 'Product created')
}

export async function updateProduct(request, response) {
  const product = await updateProductService(
    request.validatedParams.id,
    request.validatedBody,
    request.authUser,
  )
  return successResponse(response, 200, { product }, 'Product updated')
}

export async function deleteProduct(request, response) {
  const product = await deleteProductService(request.validatedParams.id, request.authUser)
  return successResponse(response, 200, { product }, 'Product archived')
}
