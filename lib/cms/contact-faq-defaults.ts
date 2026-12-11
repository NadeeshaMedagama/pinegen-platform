/** Default contact-page FAQ accordion content per geo locale. */

import { cmsSeedLocalesForPage } from "@/lib/cms/seed-locales";

export const DEFAULT_CONTACT_FAQ_TITLE = "Frequently Asked Questions";
export const DEFAULT_CONTACT_HELP_TOPICS_TITLE = "What We Can Help You With";
export const DEFAULT_CONTACT_HELP_TOPICS_DESCRIPTION =
  "You can contact PineGen AI for support with a wide range of topics related to the platform.";
export const DEFAULT_CONTACT_OPTIONS_TITLE =
  "Which Contact Option Should You Choose?";
export const DEFAULT_CONTACT_OPTIONS_DESCRIPTION =
  "If you are not sure which option is best, this quick guide can help.";
export const DEFAULT_CONTACT_MESSAGE_DETAILS_TITLE =
  "What to Include in Your Message";
export const DEFAULT_CONTACT_MESSAGE_DETAILS_BODY =
  "To help us support you faster, please include a few helpful details in your message. Let us know what you were trying to do, what happened, and what kind of help you need. If your question is related to PineGen AI usage, it also helps to share your prompt, script, or a short explanation of the result you expected.\n\nIf you are reporting a technical issue, please include the exact error message if you have it. A screenshot can also be helpful when it makes the issue easier to understand. You do not need to send a long message, but including the right details can help us guide you more clearly.";
export const DEFAULT_CONTACT_MESSAGE_DETAILS_LIST_TITLE =
  "Helpful details to include:";
export const DEFAULT_CONTACT_MESSAGE_DETAILS_ITEMS = [
  "What you were trying to do",
  "What happened",
  "Your prompt or script",
  "Any error message",
  "A screenshot if available",
];
export const DEFAULT_CONTACT_FEEDBACK_TITLE = "Send Feedback or Share an Idea";
export const DEFAULT_CONTACT_FEEDBACK_BODY =
  "The Contact Us page is not only for problems or support requests. It is also a place where you can share ideas that may help improve PineGen AI.\n\nIf you have a suggestion for a feature, an idea for a better workflow, or feedback based on your experience using the platform, we would love to hear it. User feedback plays an important role in helping us improve the product over time.";
export const DEFAULT_CONTACT_BEFORE_CONTACT_TITLE = "Before You Contact Us";
export const DEFAULT_CONTACT_BEFORE_CONTACT_BODY =
  "Before sending your message, we recommend checking the [FAQ](/faq) and [Manual](/manual) first. These resources can help answer common questions, explain how PineGen AI works, and guide you through basic platform usage. In many cases, they may already provide the information you need, which can save time and help you move forward more quickly.\n\nThe [FAQ](/faq) is useful for quick answers about general topics such as account access, billing, support options, and how to get help with Pine Script strategy generation. The [Manual](/manual) is a better place to look if you want more detailed guidance on how to use PineGen AI, understand platform features, and improve your overall workflow.\n\nYou may also find it helpful to explore the [Resources page](/resources) and our [YouTube channel](https://www.youtube.com/@pinegenai). These include useful content such as case studies, user guides, Pine Script strategies, blog articles, and videos that can help you learn more and solve simpler questions on your own.\n\nIf you still need help after checking these resources, feel free to contact us. Whether your question is technical, account-related, or connected to strategy generation, you can use the options on this page to reach out and get the support you need.";
export const DEFAULT_CONTACT_HERE_TO_HELP_TITLE = "We're Here to Help";
export const DEFAULT_CONTACT_HERE_TO_HELP_BODY =
  "Our goal is to make PineGen AI easier to use, easier to understand, and more helpful for every user. Whether you are contacting us with a support issue, a general question, a billing concern, or a business inquiry, we want the process to feel simple and clear.\n\nIf you still have questions after reading this page, just use the contact form, send an email, or choose the meeting option that fits your needs best.";

export type ContactFaqDefaultItem = {
  question: string;
  answer: string;
  order: number;
};

export type ContactOptionDefaultItem = {
  label: string;
  description: string;
  order: number;
};

export const DEFAULT_CONTACT_OPTIONS: ContactOptionDefaultItem[] = [
  {
    order: 0,
    label: "Use the contact form",
    description:
      "if you want to send a new support request, ask a general question, or share feedback through the website.",
  },
  {
    order: 1,
    label: "Use email",
    description:
      "if you prefer direct communication from your inbox or if you are already in an ongoing conversation and want to continue it.",
  },
  {
    order: 2,
    label: "Use a meeting",
    description:
      "if your request is more detailed and would be easier to discuss in real time, especially for in-depth conversations.",
  },
];

export const DEFAULT_CONTACT_HELP_TOPICS: ContactFaqDefaultItem[] = [
  {
    order: 0,
    question: "Technical Issues",
    answer:
      "Technical support is not only for major problems. You can also contact us if something feels unclear, inconsistent, or not quite right while using the platform.\n\nSharing a short explanation of the issue, along with any useful details, can help make troubleshooting easier and more effective.",
  },
  {
    order: 1,
    question: "Billing and Account Access",
    answer:
      "If you are unsure about your plan, having trouble accessing your account, or need help with a payment-related concern, you can still use this page to reach out.\n\nYou do not need to know the exact cause of the issue before contacting us. A simple explanation of the problem is enough to get started.",
  },
  {
    order: 2,
    question: "Reporting a Bug",
    answer:
      "If you think you have found a bug, please tell us where it happened, what action you were taking, what you expected to happen, and what actually happened instead. It also helps to include the page name, any error message, and a screenshot if one is available.",
  },
  {
    order: 3,
    question: "Browser or Device Details for Troubleshooting",
    answer:
      "For technical issues, browser or device details can sometimes make the problem easier to understand. If possible, include the browser you were using, your device type, and your operating system along with your message.",
  },
  {
    order: 4,
    question: "Payment Issue Troubleshooting",
    answer:
      "If your payment did not go through, was declined, or your access did not update as expected, you can still contact us through this page. It helps to mention what happened, whether you saw an error, and whether the issue is related to payment confirmation, card decline, or account access after payment.",
  },
  {
    order: 5,
    question: "Product Questions",
    answer:
      "Contact us if you want to understand how specific features work or how PineGen AI fits into your workflow. Whether you are exploring the platform for the first time or trying to use it more effectively, you can contact us with your questions.\n\nIf something on the platform feels unclear, this page is a good place to ask.",
  },
  {
    order: 6,
    question: "Feedback and Suggestions",
    answer:
      "Feedback can come in many forms, from small ideas to bigger suggestions about the overall experience. If something could be clearer, more useful, or easier to use, we would be glad to hear about it.\n\nYour input can help us understand what users need more of and what could be improved over time.",
  },
];

const US_CONTACT_FAQ: ContactFaqDefaultItem[] = [
  {
    order: 0,
    question: "How can I contact PineGen AI from the United States?",
    answer:
      "Use the contact form on this page, email info@pinegen.ai, or schedule a meeting during business hours. U.S. customers can reach our support team 24/7 through the in-app chat as well.",
  },
  {
    order: 1,
    question: "What is the fastest way to get support?",
    answer:
      "For urgent issues, use the in-app chat or the contact form with a clear subject line. Include your account email and a short description so we can help you faster.",
  },
  {
    order: 2,
    question: "When should I use the contact form?",
    answer:
      "Use the contact form for product questions, billing help, feature requests, or anything that needs a written record. Attach details about your issue and we will reply by email.",
  },
  {
    order: 3,
    question: "When should I email PineGen AI instead?",
    answer:
      "Email info@pinegen.ai when you need to share attachments, account verification details, or follow up on an existing ticket outside the contact form.",
  },
  {
    order: 4,
    question: "When should I schedule a meeting?",
    answer:
      "Book a meeting for demos, onboarding walkthroughs, team training, or complex technical discussions that are easier to resolve live.",
  },
];

const GLOBAL_CONTACT_FAQ: ContactFaqDefaultItem[] = [
  {
    order: 0,
    question: "How can I contact PineGen AI?",
    answer:
      "Use the contact form on this page, email info@pinegen.ai, or schedule a meeting. You can also reach us through in-app chat for faster help.",
  },
  {
    order: 1,
    question: "What is the fastest way to get support?",
    answer:
      "In-app chat and the contact form are usually the quickest options. Include your account email and a clear description of the issue.",
  },
  {
    order: 2,
    question: "When should I use the contact form?",
    answer:
      "Use the form for product, billing, and technical questions. It creates a trackable request our team can respond to by email.",
  },
  {
    order: 3,
    question: "When should I email PineGen AI instead?",
    answer:
      "Email info@pinegen.ai when you need to send files, verification details, or continue an existing conversation.",
  },
  {
    order: 4,
    question: "When should I schedule a meeting?",
    answer:
      "Schedule a call for demos, onboarding, or in-depth technical discussions with our team.",
  },
];

export function defaultContactFaqItems(
  locale: string,
): ContactFaqDefaultItem[] {
  const loc = locale.trim().toLowerCase();
  if (loc === "us") return US_CONTACT_FAQ;
  return GLOBAL_CONTACT_FAQ;
}

/** Locales with a live contact page (active geo only). */
export const CONTACT_SEED_LOCALES = cmsSeedLocalesForPage("contact");
