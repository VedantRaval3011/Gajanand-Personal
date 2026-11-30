import mongoose, { Schema, model } from 'mongoose';
import { UserRefSchema } from './UserRef';

// Same collection (personaldaybookentries) the main app used, so existing entries carry over.
const PersonalDaybookEntrySchema = new Schema(
  {
    date: { type: String, required: true }, // 'YYYY-MM-DD' IST calendar day
    type: { type: String, enum: ['income', 'expense'], required: true },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    amount: { type: Number, required: true, min: 0.01 },
    createdBy: { type: UserRefSchema, required: true },
    updatedBy: { type: UserRefSchema, required: true },
  },
  { timestamps: true }
);

PersonalDaybookEntrySchema.index({ date: 1, createdAt: 1 });

if (process.env.NODE_ENV !== 'production' && mongoose.models.PersonalDaybookEntry) {
  mongoose.deleteModel('PersonalDaybookEntry');
}

export default mongoose.models.PersonalDaybookEntry || model('PersonalDaybookEntry', PersonalDaybookEntrySchema);
