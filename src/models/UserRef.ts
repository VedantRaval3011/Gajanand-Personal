import { Schema } from 'mongoose';

export const UserRefSchema = new Schema(
  { userId: { type: String, required: true }, username: { type: String, required: true } },
  { _id: false }
);
