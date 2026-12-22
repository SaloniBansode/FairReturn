import mongoose from 'mongoose'

const inspectionSchema = new mongoose.Schema({
  returnRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReturnRequest', required: true, index: true },
  inspectorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  physicalCondition: {
    type: String,
    enum: ['as_described', 'good', 'damaged', 'defective', 'mismatch', 'unknown'],
  },
  missingAccessories: { type: [String], default: [] },
  inspectionNotes: { type: String, trim: true, maxlength: 5000, default: '' },
  inspectionStatus: { type: String, enum: ['assigned', 'in_progress', 'completed', 'manual_review'], default: 'assigned' },
  inspectedAt: { type: Date },
}, { timestamps: true })

inspectionSchema.index({ inspectorId: 1, inspectionStatus: 1 })

export default mongoose.models.Inspection || mongoose.model('Inspection', inspectionSchema)
