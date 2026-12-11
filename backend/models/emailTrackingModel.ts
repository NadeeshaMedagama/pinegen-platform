import mongoose from 'mongoose';

export interface IEmailTracking extends mongoose.Document {
  messageId: string;
  recipientEmail: string;
  senderEmail: string;
  subject: string;
  status: 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'unsubscribed' | 'spam' | 'failed';
  statusDetails?: {
    reason?: string;
    bounceType?: string;
    spamScore?: number;
    location?: string;
    userAgent?: string;
    ipAddress?: string;
  };
  sentAt: Date;
  deliveredAt?: Date;
  openedAt?: Date;
  clickedAt?: Date;
  bouncedAt?: Date;
  unsubscribedAt?: Date;
  markedAsSpamAt?: Date;
  failedAt?: Date;
  campaignId?: string;
  templateId?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const emailTrackingSchema = new mongoose.Schema({
  messageId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  recipientEmail: {
    type: String,
    required: true,
    index: true
  },
  senderEmail: {
    type: String,
    required: true,
    default: 'info@pinegen.ai'
  },
  subject: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'opened', 'clicked', 'bounced', 'unsubscribed', 'spam', 'failed'],
    required: true,
    default: 'sent',
    index: true
  },
  statusDetails: {
    reason: String,
    bounceType: String,
    spamScore: Number,
    location: String,
    userAgent: String,
    ipAddress: String
  },
  sentAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  deliveredAt: Date,
  openedAt: Date,
  clickedAt: Date,
  bouncedAt: Date,
  unsubscribedAt: Date,
  markedAsSpamAt: Date,
  failedAt: Date,
  campaignId: String,
  templateId: String,
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes for better query performance
emailTrackingSchema.index({ recipientEmail: 1, status: 1 });
emailTrackingSchema.index({ status: 1, createdAt: 1 });
emailTrackingSchema.index({ campaignId: 1, status: 1 });
emailTrackingSchema.index({ createdAt: 1 });

// Method to update status
emailTrackingSchema.methods.updateStatus = function(newStatus: string, details?: any) {
  this.status = newStatus;
  
  // Set timestamp based on status
  const now = new Date();
  switch (newStatus) {
    case 'delivered':
      this.deliveredAt = now;
      break;
    case 'opened':
      this.openedAt = now;
      break;
    case 'clicked':
      this.clickedAt = now;
      break;
    case 'bounced':
      this.bouncedAt = now;
      break;
    case 'unsubscribed':
      this.unsubscribedAt = now;
      break;
    case 'spam':
      this.markedAsSpamAt = now;
      break;
    case 'failed':
      this.failedAt = now;
      break;
  }
  
  if (details) {
    this.statusDetails = { ...this.statusDetails, ...details };
  }
  
  this.updatedAt = now;
  return this.save();
};

const EmailTracking = mongoose.models.EmailTracking || mongoose.model<IEmailTracking>('EmailTracking', emailTrackingSchema);

export default EmailTracking;
