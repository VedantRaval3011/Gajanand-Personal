import mongoose, { Schema, model } from 'mongoose';

// One document (key 'default'): the hashed 4-digit PIN plus the brute-force lock state.
// Kept in the database, not in memory, so the lock survives serverless cold starts.
const PersonalDaybookAuthSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    pinHash: { type: String, required: true },
    failedAttempts: { type: Number, required: true, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastResetAt: { type: Date, default: null },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== 'production' && mongoose.models.PersonalDaybookAuth) {
  mongoose.deleteModel('PersonalDaybookAuth');
}

export default mongoose.models.PersonalDaybookAuth || model('PersonalDaybookAuth', PersonalDaybookAuthSchema);
