import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema({
  line1: { type: String, trim: true, maxlength: 160 },
  line2: { type: String, trim: true, maxlength: 160 },
  city: { type: String, trim: true, maxlength: 100 },
  region: { type: String, trim: true, maxlength: 100 },
  postalCode: { type: String, trim: true, maxlength: 24 },
  country: { type: String, trim: true, maxlength: 100 },
}, { _id: false })

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  passwordHash: { type: String, required: true, select: false, minlength: 20 },
  role: { type: String, required: true, enum: ['customer', 'seller', 'inspector', 'admin'], default: 'customer' },
  phone: { type: String, trim: true, maxlength: 32 },
  address: { type: addressSchema },
  isActive: { type: Boolean, default: true },
  authTokenVersion: { type: Number, default: 0, min: 0, select: false },
}, { timestamps: true })

userSchema.index({ email: 1 }, { unique: true })
userSchema.set('toJSON', {
  transform(_document, result) {
    delete result.passwordHash
    delete result.authTokenVersion
    delete result.__v
    return result
  },
})
userSchema.set('toObject', {
  transform(_document, result) {
    delete result.passwordHash
    delete result.authTokenVersion
    delete result.__v
    return result
  },
})

export default mongoose.models.User || mongoose.model('User', userSchema)
