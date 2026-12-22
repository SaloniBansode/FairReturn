import mongoose from 'mongoose'

const appealSchema = new mongoose.Schema({
  returnRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReturnRequest', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  appealReason: { type: String, required: true, trim: true, minlength: 1, maxlength: 5000 },
  supportingEvidence: { type: [String], default: [] },
  appealStatus: { type: String, enum: ['submitted', 'in_review', 'resolved', 'withdrawn'], default: 'submitted' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolution: { type: String, trim: true, maxlength: 5000 },
}, { timestamps: true })

appealSchema.index({ customerId:  1, appealStatus: 1 })

export default mongoose.models.Appeal || mongoose.model('Appeal', appealSchema)
