import mongoose from 'mongoose'

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
  entityType: {
    type: String,
    required: true,
    enum: ['user', 'product', 'order', 'return_request', 'condition_record', 'verification_report', 'inspection', 'appeal', 'return_policy', 'notification', 'platform'],
  },
  entityId: { type: String, required: true, trim: true, maxlength: 128 },
  details: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  timestamp: { type: Date, required: true, default: Date.now },
}, { timestamps: { createdAt: 'timestamp', updatedAt: false } })

auditLogSchema.index({ userId: 1, timestamp: -1 })
auditLogSchema.index({ entityType: 1, entityId: 1, timestamp: -1 })

export default mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema)
