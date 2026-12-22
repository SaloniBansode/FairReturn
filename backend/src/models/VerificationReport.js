import mongoose from 'mongoose'

const verificationReportSchema = new mongoose.Schema({
  returnRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReturnRequest', required: true, index: true },
  verificationType: {
    type: String,
    required: true,
    enum: ['image_comparison', 'invoice_ocr', 'identity', 'damage', 'comprehensive', 'manual'],
  },
  findings: { type: [String], default: [] },
  riskIndicators: { type: [String], default: [] },
  recommendation: {
    type: String,
    required: true,
    enum: ['no_discrepancy', 'potential_mismatch', 'potential_damage', 'missing_accessories', 'insufficient_evidence', 'manual_review'],
  },
  confidence: { type: Number, min: 0, max: 1 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, required: true, default: Date.now },
}, { timestamps: { createdAt: false, updatedAt: false } })

verificationReportSchema.index({ returnRequestId: 1, createdAt: -1 })

export default mongoose.models.VerificationReport || mongoose.model('VerificationReport', verificationReportSchema)
