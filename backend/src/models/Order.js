import mongoose from 'mongoose'

const orderProductSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  unitPrice: { type: Number, required: true, min: 0 },
}, { _id: false })

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 80 },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  products: { type: [orderProductSchema], required: true, validate: value => value.length > 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  orderStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
    default: 'pending',
  },
  purchaseDate: { type: Date, required: true, default: Date.now },
  deliveryDate: { type: Date },
}, { timestamps: true })

orderSchema.index({ orderNumber: 1 }, { unique: true })
orderSchema.index({ customerId: 1, purchaseDate: -1 })

export default mongoose.models.Order || mongoose.model('Order', orderSchema)
