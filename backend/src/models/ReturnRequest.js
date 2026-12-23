import mongoose from 'mongoose'

const returnRequestSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  reason: {
    type: String,
    required: true,
    enum: ['wrong_size', 'wrong_product', 'damaged', 'defective', 'missing_accessories', 'not_as_described', 'change_of_mind', 'other'],
  },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  evidenceImages: { type: [String], default: [] },
  returnStatus: {
    type: String,
    enum: ['requested', 'under_review', 'approved', 'rejected', 'inspection', 'completed', 'appealed', 'cancelled'],
    default: 'requested',
  },
  submittedAt: { type: Date, required: true, default: Date.now },
}, { timestamps: true })

returnRequestSchema.index({ customerId: 1, submittedAt: -1 })
returnRequestSchema.index({ returnStatus: 1, submittedAt: -1 })
returnRequestSchema.index(
  { orderId: 1, productId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      returnStatus: { $in: ['requested', 'under_review', 'inspection', 'appealed'] },
    },
  },
)

export default mongoose.models.ReturnRequest || mongoose.model('ReturnRequest', returnRequestSchema)
