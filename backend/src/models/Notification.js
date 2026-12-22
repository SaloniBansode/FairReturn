import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 180 },
  message: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  notificationType: {
    type: String,
    required: true,
    enum: ['return_update', 'appeal_update', 'inspection_update', 'order_update', 'system'],
  },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, required: true, default: Date.now },
}, { timestamps: { createdAt: false, updatedAt: false } })

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 })

export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema)
