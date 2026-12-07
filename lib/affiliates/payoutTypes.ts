export interface BankPayoutDetails {
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  swiftBic: string;
  routingNumber?: string;
  bankCountry: string;
  currency: string;
}

export interface WisePayoutDetails {
  email: string;
  fullName: string;
  currency: string;
  wiseTag?: string;
}

export interface PayoutFormState {
  bank: BankPayoutDetails;
  wise: WisePayoutDetails;
  paypalEmail: string;
  stripeEmail: string;
}

export const INITIAL_PAYOUT_FORM_STATE: PayoutFormState = {
  bank: {
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    swiftBic: "",
    routingNumber: "",
    bankCountry: "",
    currency: "USD",
  },
  wise: {
    email: "",
    fullName: "",
    currency: "USD",
    wiseTag: "",
  },
  paypalEmail: "",
  stripeEmail: "",
};

export const DEFAULT_PAYOUT_FORM_STATE = INITIAL_PAYOUT_FORM_STATE;

export const COMMON_CURRENCIES = [
  { code: "USD", label: "USD - US Dollar ($)" },
  { code: "EUR", label: "EUR - Euro (€)" },
  { code: "GBP", label: "GBP - British Pound (£)" },
  { code: "CAD", label: "CAD - Canadian Dollar ($)" },
  { code: "AUD", label: "AUD - Australian Dollar ($)" },
  { code: "SGD", label: "SGD - Singapore Dollar ($)" },
  { code: "JPY", label: "JPY - Japanese Yen (¥)" },
  { code: "CHF", label: "CHF - Swiss Franc (CHF)" },
  { code: "AED", label: "AED - UAE Dirham" },
  { code: "Other", label: "Other Currency" },
];

export function validateAndFormatPayout(
  method: string,
  state: PayoutFormState
): {
  valid: boolean;
  error?: string;
  payoutAddress: string;
  payoutDetails: Record<string, any>;
} {
  const normMethod = (method || "").trim().toLowerCase();

  if (normMethod === "bank transfer" || normMethod === "bank") {
    const {
      accountHolderName,
      bankName,
      accountNumber,
      swiftBic,
      routingNumber,
      bankCountry,
      currency,
    } = state.bank;

    if (!accountHolderName.trim()) {
      return {
        valid: false,
        error: "Please enter the account holder full legal name.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }
    if (!bankName.trim()) {
      return {
        valid: false,
        error: "Please enter your bank name.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }
    if (!accountNumber.trim()) {
      return {
        valid: false,
        error: "Please enter your account number or IBAN.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }
    if (!swiftBic.trim()) {
      return {
        valid: false,
        error: "Please enter your SWIFT / BIC code.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }
    if (!bankCountry.trim()) {
      return {
        valid: false,
        error: "Please enter your bank country.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }

    const cleanSwift = swiftBic.trim().toUpperCase();
    const cleanRouting = (routingNumber || "").trim();
    const cleanCountry = bankCountry.trim();
    const cleanCurrency = currency || "USD";

    const parts = [
      `Bank: ${bankName.trim()}`,
      `Name: ${accountHolderName.trim()}`,
      `Acct: ${accountNumber.trim()}`,
      `SWIFT: ${cleanSwift}`,
    ];
    if (cleanRouting) {
      parts.push(`Routing: ${cleanRouting}`);
    }
    parts.push(`Country: ${cleanCountry} (${cleanCurrency})`);

    const details: Record<string, any> = {
      accountHolderName: accountHolderName.trim(),
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      swiftBic: cleanSwift,
    };
    if (cleanRouting) {
      details.routingNumber = cleanRouting;
    }
    details.bankCountry = cleanCountry;
    details.currency = cleanCurrency;

    return {
      valid: true,
      payoutAddress: parts.join(" | "),
      payoutDetails: details,
    };
  }

  if (normMethod === "wise") {
    const { email, fullName, currency, wiseTag } = state.wise;

    if (!email.trim() || !email.includes("@")) {
      return {
        valid: false,
        error: "Please enter a valid Wise account email.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }
    if (!fullName.trim()) {
      return {
        valid: false,
        error: "Please enter the recipient full name on your Wise account.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }

    const cleanCurrency = currency || "USD";
    const cleanTag = (wiseTag || "").trim();

    const parts = [
      `Wise Email: ${email.trim()}`,
      `Recipient: ${fullName.trim()}`,
      `Currency: ${cleanCurrency}`,
    ];
    if (cleanTag) {
      parts.push(`Tag: ${cleanTag}`);
    }

    const details: Record<string, any> = {
      email: email.trim(),
      fullName: fullName.trim(),
      currency: cleanCurrency,
    };
    if (cleanTag) {
      details.wiseTag = cleanTag;
    }

    return {
      valid: true,
      payoutAddress: parts.join(" | "),
      payoutDetails: details,
    };
  }

  if (normMethod === "paypal") {
    const email = state.paypalEmail.trim();
    if (!email || !email.includes("@")) {
      return {
        valid: false,
        error: "Please enter a valid PayPal email address.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }

    return {
      valid: true,
      payoutAddress: email,
      payoutDetails: {
        email,
      },
    };
  }

  if (normMethod === "stripe") {
    const stripeVal = state.stripeEmail.trim();
    if (!stripeVal) {
      return {
        valid: false,
        error: "Please enter your Stripe email or Connect Account ID.",
        payoutAddress: "",
        payoutDetails: {},
      };
    }

    return {
      valid: true,
      payoutAddress: stripeVal,
      payoutDetails: {
        stripeEmail: stripeVal,
      },
    };
  }

  // Fallback for any other method
  const fallback =
    state.paypalEmail.trim() ||
    state.wise.email.trim() ||
    state.bank.accountNumber.trim();
  if (!fallback) {
    return {
      valid: false,
      error: "Please enter your payout account details.",
      payoutAddress: "",
      payoutDetails: {},
    };
  }

  return {
    valid: true,
    payoutAddress: fallback,
    payoutDetails: { raw: fallback },
  };
}

export const validatePayoutDetails = validateAndFormatPayout;
