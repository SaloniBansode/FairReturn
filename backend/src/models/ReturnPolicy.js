import mongoose from 'mongoose'

const returnPolicySchema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  returnWindowDays: { type: Number, required: true, min: 0, max: 365, validate: Number.isInteger },
  conditions: { type: [String], default: [] },
  policyStatus: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft' },
}, { timestamps: true })

returnPolicySchema.index(
  { sellerId: 1, category: 1 },
  {
    unique: true,
    partialFilterExpression: { sellerId: { $type: 'objectId' } },
  },
)
returnPolicySchema.index({ category: 1, policyStatus: 1 })

export default mongoose.models.ReturnPolicy || mongoose.model('ReturnPolicy', returnPolicySchema)
