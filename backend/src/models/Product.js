import mongoose from 'mongoose'

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  SKU: { type: String, required: true, trim: true, uppercase: true, maxlength: 80 },
  price: { type: Number, required: true, min: 0 },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  images: { type: [String], default: [] },
  stock: { type: Number, required: true, min: 0, validate: Number.isInteger, default: 0 },
  status: { type: String, enum: ['draft', 'active', 'inactive', 'archived'], default: 'draft' },
}, { timestamps: true })

productSchema.index({ SKU: 1 }, { unique: true })
productSchema.index({ sellerId: 1, category: 1 })

export default mongoose.models.Product || mongoose.model('Product', productSchema)
