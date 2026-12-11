import mongoose from 'mongoose';

export interface ICopyFeedback extends mongoose.Document {
  ip: string;
  email?: string;
  copyTimestamp: Date;
  feedbackStatus: 'pending' | 'satisfied' | 'not_satisfied' | 'ignored';
  feedbackTime?: Date;
  feedbackMessage: string;
}

const copyFeedbackSchema = new mongoose.Schema({
  ip: {
    type: String,
    required: true,
    index: true,
  },
  email: {
    type: String,
    required: false,
  },
  copyTimestamp: {
    type: Date,
    required: true,
    default: Date.now,
  },
  feedbackStatus: {
    type: String,
    enum: ['pending', 'satisfied', 'not_satisfied', 'ignored'],
    default: 'pending',
    required: true,
  },
  feedbackTime: {
    type: Date,
    required: false,
  },
  feedbackMessage: {
    type: String,
    required: false,
    default: '',
  },
});

const CopyFeedback = mongoose.models.CopyFeedback || mongoose.model<ICopyFeedback>('CopyFeedback', copyFeedbackSchema);

export default CopyFeedback; 