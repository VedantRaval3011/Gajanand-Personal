import mongoose, { Schema, model } from 'mongoose';
import { UserRefSchema } from './UserRef';

// Opening balance of the Personal Day Book (collection personaldaybooksettings).
const PersonalDaybookSettingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    openingBalance: { type: Number, required: true },
    asOfDate: { type: String, required: true }, // 'YYYY-MM-DD'
    updatedBy: { type: UserRefSchema, required: true },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== 'production' && mongoose.models.PersonalDaybookSetting) {
  mongoose.deleteModel('PersonalDaybookSetting');
}

export default mongoose.models.PersonalDaybookSetting || model('PersonalDaybookSetting', PersonalDaybookSettingSchema);
