import mongoose from 'mongoose'

const productConditionRecordSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  condition: { type: String, required: true, enum: ['new', 'good', 'fair', 'damaged', 'defective', 'unknown'] },
  images: { type: [String], default: [] },
  accessories: { type: [String], default: [] },
  recordedAt: { type: Date, required: true, default: Date.now },
}, { timestamps: true })

export default mongoose.models.ProductConditionRecord || mongoose.model('ProductConditionRecord', productConditionRecordSchema)
