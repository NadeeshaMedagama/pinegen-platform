import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export interface ICustomer extends mongoose.Document {
  email: string;
  canonicalEmail?: string;
  submittedEmail?: string;
  plusPrefixes?: string[];
  password: string;
  createdAt: Date;
  lastLogin?: Date;
  isVerified: boolean;
  comparePassword(candidatePassword: string): Promise<boolean>;
  isDeleted?: boolean;
  deletedAt?: Date;
  ips?: string[];
  locations?: Array<{
    ip?: string;
    country?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
    org?: string;
  }>;
  package?: string;
  profileName: string;
  hasSeenDashboardTour: boolean;
  links: {
    tradingview: string;
    telegram: string;
    github: string;
    website: string;
  };
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  referralCode?: string;
  referralCodeCreatedAt?: Date;
  /**
   * When explicitly true (new signups), the user must finish /onboarding before /app.
   * Omitted on legacy documents; those accounts are treated as onboarded in API logic.
   */
  needsOnboarding?: boolean;
  /**
   * Legacy fields — kept as optional for existing documents.
   * New completions write to the `customer_onboarding` collection instead.
   * @deprecated Use `customer_onboarding` collection.
   */
  onboardingCompletedAt?: Date;
  onboardingProfile?: {
    tradingExperience: string;
    pineScriptExperience: string;
    goals: string[];
    markets: string[];
    tradingStyle: string;
    referralSources: string[];
  };
}

const customerSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  canonicalEmail: {
    type: String,
    trim: true,
    lowercase: true,
  },
  submittedEmail: {
    type: String,
    trim: true,
  },
  plusPrefixes: {
    type: [String],
    default: []
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password should be at least 6 characters']
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  ips: {
    type: [String],
    default: []
  },
  locations: {
    type: [
      new mongoose.Schema(
        {
          ip: { type: String },
          country: { type: String },
          region: { type: String },
          city: { type: String },
          latitude: { type: Number },
          longitude: { type: Number },
          timezone: { type: String },
          org: { type: String }
        },
        { _id: false }
      )
    ],
    default: []
  },
  package: {
    type: String,
    default: 'hobby'
  },
  profileName: {
    type: String,
    default: ''
  },
  hasSeenDashboardTour: {
    type: Boolean,
    default: false
  },
  links: {
    tradingview: { type: String, default: '' },
    telegram: { type: String, default: '' },
    github: { type: String, default: '' },
    website: { type: String, default: '' }
  },
  utmSource: { type: String, default: '' },
  utmMedium: { type: String, default: '' },
  utmCampaign: { type: String, default: '' },
  utmTerm: { type: String, default: '' },
  utmContent: { type: String, default: '' },
  referralCode: {
    type: String,
    // unique and sparse are handled via schema.index() below
    uppercase: true,
    trim: true
  },
  referralCodeCreatedAt: { type: Date },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  needsOnboarding: { type: Boolean },
  // Legacy fields — not written by new code; kept for backward-compat with existing docs.
  // New onboarding data lives in the `customer_onboarding` collection.
  onboardingCompletedAt: { type: Date },
  onboardingProfile: {
    type: new mongoose.Schema(
      {
        tradingExperience: { type: String, default: '' },
        pineScriptExperience: { type: String, default: '' },
        goals: { type: [String], default: [] },
        markets: { type: [String], default: [] },
        tradingStyle: { type: String, default: '' },
        referralSources: { type: [String], default: [] },
      },
      { _id: false },
    ),
    default: undefined,
  },
});

// Hash password before saving
customerSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method to check password validity
customerSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// Create indexes for performance and uniqueness
// Note: email index is automatically created by unique: true in field definition
// referralCode needs explicit index for sparse unique constraint
customerSchema.index({ referralCode: 1 }, { unique: true, sparse: true }); // For unique referral codes
customerSchema.index({ canonicalEmail: 1 }, { unique: true, sparse: true }); // For uniqueness on canonical emails

const Customer = mongoose.models.Customer || mongoose.model<ICustomer>('Customer', customerSchema);

export default Customer; 