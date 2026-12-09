/**
 * Canonical manual page structure for CMS export and live navigation.
 * `contentKeys` may list multiple message blocks merged into one sidebar page.
 */

import { cmsSeedLocalesForPage } from "@/lib/cms/seed-locales";

export type ManualPageImage = {
  url: string;
  alt: string;
  /** Insert image after the first block whose text contains this (case-insensitive). */
  insertAfterTitle?: string;
};

export type ManualPageDefinition = {
  slug: string;
  navGroupId: string;
  sidebarLabelKey: string;
  contentKeys: string[];
  order: number;
  images?: ManualPageImage[];
};

export const MANUAL_NAV_GROUP_DEFS = [
  { id: "gettingStarted", titleKey: "sidebar.gettingStarted", order: 0 },
  { id: "coreWorkflow", titleKey: "sidebar.coreWorkflow", order: 1 },
  { id: "creditsBilling", titleKey: "sidebar.creditsBilling", order: 2 },
  { id: "support", titleKey: "sidebar.support", order: 3 },
] as const;

export const MANUAL_PAGE_DEFINITIONS: ManualPageDefinition[] = [
  {
    slug: "welcome",
    navGroupId: "gettingStarted",
    sidebarLabelKey: "sidebar.welcome",
    contentKeys: [
      "welcome",
      "firstProject",
      "keyFeatures",
      "pricingOverview",
      "whyChoose",
    ],
    order: 0,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/1pg_What_is_Pine_Gen_AI_aadd4bdb63.png",
        alt: "What is PineGen AI",
        insertAfterTitle: "What is PineGen AI",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pq_1_Supported_Pine_Script_Versions_2b422fcdfa.png",
        alt: "Supported Pine Script versions",
        insertAfterTitle: "Supported Pine versions",
      },
      {
        url: "https://cms.pinegen.ai/uploads/1pg_Pricing_Plans_and_Credits_mothly_41f4a03fcb.png",
        alt: "Monthly pricing plans",
        insertAfterTitle: "Monthly",
      },
      {
        url: "https://cms.pinegen.ai/uploads/1pg_Pricing_Plans_and_Credits_yearly_bffdf5170c.png",
        alt: "Yearly pricing plans",
        insertAfterTitle: "Yearly",
      },
    ],
  },
  {
    slug: "createAccount",
    navGroupId: "gettingStarted",
    sidebarLabelKey: "sidebar.createAccount",
    contentKeys: ["createAccount"],
    order: 1,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg2_Step_1_Visit_Pine_Gen_AI_Website_cc89936ca0.png",
        alt: "Visit PineGen AI website",
        insertAfterTitle: "Step 1",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg2_Option_A_Sign_up_with_Email_c1a127722d.png",
        alt: "Sign up with email",
        insertAfterTitle: "Option A",
      },
      {
        url: "https://cms.pinegen.ai/uploads/Option_B_Continue_with_Google_1ad0eacc50.png",
        alt: "Continue with Google",
        insertAfterTitle: "Option B",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg2_Step_3_Verify_Your_Email_dbf9e58817.png",
        alt: "Verify your email",
        insertAfterTitle: "Step 3",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg_2_Step_4_Select_your_plan_Free_or_Paid_d7e84a16f0.png",
        alt: "Select your plan",
        insertAfterTitle: "Step 4",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg_2_Step_5_Complete_Your_Initial_Account_Setup_f4fbf9ca31.png",
        alt: "Complete account setup",
        insertAfterTitle: "Step 5",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg_2_Step_5_Complete_Your_Initial_Account_Setup_2_b907dfb1c0.png",
        alt: "Account setup continued",
        insertAfterTitle: "Step 5",
      },
    ],
  },
  {
    slug: "emailVerification",
    navGroupId: "gettingStarted",
    sidebarLabelKey: "sidebar.emailVerification",
    contentKeys: ["emailVerification"],
    order: 2,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg3_1_Email_Verification_Process_Step_by_Step_86cbe7462f.png",
        alt: "Email verification process",
        insertAfterTitle: "Email Verification Process",
      },
    ],
  },
  {
    slug: "loginIssues",
    navGroupId: "gettingStarted",
    sidebarLabelKey: "sidebar.loginIssues",
    contentKeys: ["loginIssues"],
    order: 3,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg_4_1_Forgot_Password_Password_Reset_Step_by_Step_7a4450efa8.png",
        alt: "Forgot password reset",
        insertAfterTitle: "Forgot Password",
      },
    ],
  },
  {
    slug: "goodPrompt",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.goodPrompt",
    contentKeys: ["goodPrompt"],
    order: 0,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg_5_Above_Good_Prompt_vs_Bad_Prompt_d4fe6e29a6.png",
        alt: "Good prompt vs bad prompt",
        insertAfterTitle: "Good Prompt",
      },
    ],
  },
  {
    slug: "longPrompts",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.longPrompts",
    contentKeys: ["longPrompts"],
    order: 1,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg6_Character_Limit_Rule_3d342eb948.png",
        alt: "Character limit rule",
        insertAfterTitle: "Character",
      },
    ],
  },
  {
    slug: "chatMemory",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.chatMemory",
    contentKeys: ["chatMemory"],
    order: 2,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg7_above_Using_Chat_Memory_in_Pine_Gen_AI_Best_Practices_503d4e6cde.png",
        alt: "Chat memory best practices",
        insertAfterTitle: "Chat Memory",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg7_below_the_last_example_2d762eb371.png",
        alt: "Chat memory example",
        insertAfterTitle: "Example",
      },
    ],
  },
  {
    slug: "manageThreads",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.manageThreads",
    contentKeys: ["manageThreads"],
    order: 3,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg8_below_Managing_Multiple_Strategies_1dc60fdf4d.png",
        alt: "Managing multiple strategies",
        insertAfterTitle: "Managing Multiple",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg8_below_Deleting_a_Thread_And_What_Is_Lost_5f7ffae612.png",
        alt: "Deleting a thread",
        insertAfterTitle: "Deleting",
      },
    ],
  },
  {
    slug: "promptBuilder",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.promptBuilder",
    contentKeys: ["promptBuilder"],
    order: 4,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg9_above_Step_1_Open_the_Prompt_Builder_5dfc2c61af.png",
        alt: "Open the prompt builder",
        insertAfterTitle: "Step 1",
      },
    ],
  },
  {
    slug: "exportSharing",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.exportSharing",
    contentKeys: ["exportSharing"],
    order: 5,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg10_below_1_Exporting_Code_Copy_f7a0f7a814.png",
        alt: "Exporting code",
        insertAfterTitle: "Export",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg10_below_Step_3_Trading_View_Test_Pine_Editor_Strategy_Tester_4dba6b8aae.png",
        alt: "TradingView test",
        insertAfterTitle: "TradingView",
      },
    ],
  },
  {
    slug: "settingsAccount",
    navGroupId: "coreWorkflow",
    sidebarLabelKey: "sidebar.settingsAccount",
    contentKeys: ["settingsAccount"],
    order: 6,
    images: [
      {
        url: "https://cms.pinegen.ai/uploads/pg11_below_1_Profile_Settings_919de0ad2f.png",
        alt: "Profile settings",
        insertAfterTitle: "Profile",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg11_below_2_Change_Plan_and_Subscription_Management_e95775267d.png",
        alt: "Change plan",
        insertAfterTitle: "Change Plan",
      },
      {
        url: "https://cms.pinegen.ai/uploads/pg11_below_5_Deleting_Your_Account_What_Happens_f73edc5f5a.png",
        alt: "Deleting your account",
        insertAfterTitle: "Deleting",
      },
    ],
  },
  {
    slug: "howCreditsWork",
    navGroupId: "creditsBilling",
    sidebarLabelKey: "sidebar.howCreditsWork",
    contentKeys: ["howCreditsWork"],
    order: 0,
  },
  {
    slug: "billingFAQ",
    navGroupId: "creditsBilling",
    sidebarLabelKey: "sidebar.billingFAQ",
    contentKeys: ["billingFAQ"],
    order: 1,
  },
  {
    slug: "support",
    navGroupId: "support",
    sidebarLabelKey: "sidebar.supportItem",
    contentKeys: ["support"],
    order: 0,
  },
  {
    slug: "troubleshootingHub",
    navGroupId: "support",
    sidebarLabelKey: "sidebar.troubleshootingHub",
    contentKeys: ["troubleshootingHub"],
    order: 1,
  },
];

/** Locales with a live manual page (active geo only: global + US). */
export const MANUAL_SEED_LOCALES = cmsSeedLocalesForPage("manual");
