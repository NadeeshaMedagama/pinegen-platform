"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, m } from "framer-motion";
import {
  FiDownload,
  FiEye,
  FiFileText,
  FiImage,
  FiLayout,
  FiVideo,
  FiCamera,
  FiShield,
  FiBookOpen,
  FiHelpCircle,
  FiPlus,
  FiMinus,
  FiX,
  FiCopy,
  FiCheck,
} from "react-icons/fi";
import { FaYoutube, FaInstagram, FaXTwitter } from "react-icons/fa6";
import { IoColorPaletteOutline } from "react-icons/io5";

function generatePartnerAgreementPdfBlob(): Blob {
  const lines = [
    { text: "PINEGEN AI PARTNER PROGRAM AGREEMENT", bold: true, size: 16, dy: 30 },
    { text: "Effective: 2026 | Program: PineGen AI Affiliate & Partnership Program", bold: false, size: 9, dy: 24 },
    { text: "1. APPOINTMENT & SCOPE", bold: true, size: 12, dy: 18 },
    { text: "PineGen AI (\"Company\") grants the Partner a non-exclusive, revocable right to", bold: false, size: 10, dy: 14 },
    { text: "promote and refer prospective users to PineGen AI services in accordance with this Agreement.", bold: false, size: 10, dy: 22 },
    { text: "2. COMMISSION STRUCTURE & ATTRIBUTION", bold: true, size: 12, dy: 18 },
    { text: "- Commission Rate: 30% recurring monthly commission on eligible customer payments for 6 months.", bold: false, size: 10, dy: 14 },
    { text: "- Attribution Window: 60-day cookie tracking from initial link click to signup.", bold: false, size: 10, dy: 14 },
    { text: "- Minimum Payout: $50.00 USD threshold. Balances below roll over to following cycle.", bold: false, size: 10, dy: 14 },
    { text: "- Payout Schedule: Monthly disbursement on the 1st of every calendar month.", bold: false, size: 10, dy: 14 },
    { text: "- Payout Methods: Stripe Connect, Direct Bank Transfer (ACH / SEPA / Wire), or PayPal.", bold: false, size: 10, dy: 22 },
    { text: "3. PROMOTIONAL RESTRICTIONS & GUIDELINES (Section 2.2)", bold: true, size: 12, dy: 18 },
    { text: "- Trademark Bidding Prohibited: No PPC bids on \"PineGen\", \"PineGen AI\", or brand variants.", bold: false, size: 10, dy: 14 },
    { text: "- Non-Compete / Exclusivity: No promotion of competing Pine Script generators without consent.", bold: false, size: 10, dy: 14 },
    { text: "- FTC Disclosures: Clear disclosure (#ad, #affiliate, or spoken statement) is mandatory.", bold: false, size: 10, dy: 14 },
    { text: "- Accurate Claims: Do not guarantee trading returns or present software as financial advice.", bold: false, size: 10, dy: 14 },
    { text: "- Anti-Spam: Zero tolerance for unsolicited messaging, spam, or misleading redirects.", bold: false, size: 10, dy: 22 },
    { text: "4. DURATION & TERMINATION", bold: true, size: 12, dy: 18 },
    { text: "Either party may terminate with 7 days written notice. Immediate for breach of terms.", bold: false, size: 10, dy: 24 },
    { text: "Official Support & Inquiries: partner@pinegen.ai | https://pinegen.ai", bold: false, size: 9, dy: 0 },
  ];

  let stream = "BT\n";
  let currentY = 780;
  for (const line of lines) {
    if (line.text) {
      const font = line.bold ? "/F2" : "/F1";
      const escaped = line.text
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
      stream += `${font} ${line.size} Tf\n50 ${currentY} Td\n(${escaped}) Tj\n`;
    }
    currentY -= line.dy;
  }
  stream += "ET";

  const streamLen = stream.length;
  const pdfHeader = "%PDF-1.4\n";
  const parts: string[] = [pdfHeader];
  let currentOffset = pdfHeader.length;
  const offsets: number[] = [];

  function addPart(str: string) {
    offsets.push(currentOffset);
    parts.push(str);
    currentOffset += str.length;
  }

  addPart("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  addPart("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  addPart(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> >> >> /Contents 4 0 R >>\nendobj\n"
  );
  addPart(`4 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}\nendstream\nendobj\n`);

  const xrefOffset = currentOffset;
  let xref = "xref\n0 5\n0000000000 65535 f \n";
  for (const off of offsets) {
    xref += String(off).padStart(10, "0") + " 00000 n \n";
  }
  xref += `trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(xref);

  return new Blob(parts, { type: "application/pdf" });
}

interface PlatformAsset {
  name: string;
  dimensions: string;
  width: number;
  height: number;
  url?: string;
}

interface PlatformCard {
  id: string;
  name: string;
  iconBg: string;
  iconNode: React.ReactNode;
  assets: PlatformAsset[];
}

const PLATFORM_CARDS: PlatformCard[] = [
  {
    id: "youtube",
    name: "YouTube",
    iconBg: "bg-[#FF0000]",
    iconNode: <FaYoutube className="w-3.5 h-3.5 text-white" />,
    assets: [
      {
        name: "Channel banner",
        dimensions: "2560 × 1440 px",
        width: 2560,
        height: 1440,
        url: "https://cms.pinegen.ai/uploads/5306880958655750001_538569c158.zip",
      },
      {
        name: "Video thumbnail",
        dimensions: "1280 × 720 px",
        width: 1280,
        height: 720,
        url: " https://cms.pinegen.ai/uploads/4691013709159416347_2_dafbb138a9.zip ",
      },
    ],
  },
  {
    id: "instagram",
    name: "Instagram",
    iconBg: "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
    iconNode: <FaInstagram className="w-3.5 h-3.5 text-white" />,
    assets: [
      {
        name: "Square post",
        dimensions: "1080 × 1080 px",
        width: 1080,
        height: 1080,
        url: " https://cms.pinegen.ai/uploads/4935333987889956958_5739f7e320.zip ",
      },
      {
        name: "Story",
        dimensions: "1080 × 1920 px",
        width: 1080,
        height: 1920,
        url: " https://cms.pinegen.ai/uploads/2546174386017534783_6e0d015e64.zip ",
      },
    ],
  },
  {
    id: "twitter",
    name: "X / Twitter",
    iconBg: "bg-black border border-white/20",
    iconNode: <FaXTwitter className="w-3 h-3 text-white" />,
    assets: [
      {
        name: "X / Twitter Card",
        dimensions: "1500 × 500 px",
        width: 1500,
        height: 500,
        url: " https://cms.pinegen.ai/uploads/4691013709925145705_13f411fab0.zip "
      },
    ],
  },
];

export default function AffiliateResourcesView() {
  const [showBrandGuide, setShowBrandGuide] = useState(false);
  const [showInstagramCaptions, setShowInstagramCaptions] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSocialBanners, setShowSocialBanners] = useState(false);
  const [showFaqSection, setShowFaqSection] = useState(false);
  const [openFaqIndexes, setOpenFaqIndexes] = useState<number[]>([0, 1]);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [walkthroughModalOpen, setWalkthroughModalOpen] = useState(false);

  const toggleFaq = (index: number) => {
    if (openFaqIndexes.includes(index)) {
      setOpenFaqIndexes(openFaqIndexes.filter((i) => i !== index));
    } else {
      setOpenFaqIndexes([...openFaqIndexes, index]);
    }
  };

  const downloadBlob = (blob: Blob, filename: string, itemName: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDownloadToast(`Downloaded ${itemName}`);
    setTimeout(() => setDownloadToast(null), 3500);
  };

  const handleDownloadText = (itemName: string, content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    downloadBlob(blob, filename, itemName);
  };

  const handleDownloadPartnerAgreement = () => {
    try {
      const pdfBlob = generatePartnerAgreementPdfBlob();
      downloadBlob(pdfBlob, "PineGen_AI_Partner_Agreement.pdf", "Partner Agreement (PDF)");
    } catch {
      handleDownloadText(
        "Partner Agreement (TXT)",
        "PINEGEN AI PARTNER PROGRAM AGREEMENT\n\nEffective: 2026\nProgram: PineGen AI Affiliate & Partnership Program\n\n1. Scope: Non-exclusive partner referral license\n2. Commission: 30% recurring monthly commission for 6 months\n3. Section 2.2 Promotional Restrictions: No PPC trademark bidding, FTC disclosures mandatory.\n4. Inquiries: partner@pinegen.ai",
        "PineGen_AI_Partner_Agreement.txt"
      );
    }
  };

  const handleCopy = (text: string, label: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      } else if (typeof document !== "undefined") {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedKey(text);
      setDownloadToast(`Copied ${label} (${text}) to clipboard!`);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === text ? null : curr));
      }, 2000);
      setTimeout(() => {
        setDownloadToast((curr) => (curr?.includes(text) ? null : curr));
      }, 3000);
    } catch {
      setDownloadToast(`Copied ${label}`);
      setTimeout(() => setDownloadToast(null), 3000);
    }
  };

  const handleDownloadPlatformAsset = (
    platformName: string,
    assetName: string,
    width: number,
    height: number
  ) => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (ctx) {

        const bgGrad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          10,
          width / 2,
          height / 2,
          Math.max(width, height)
        );
        bgGrad.addColorStop(0, "#1A192A");
        bgGrad.addColorStop(0.5, "#12111C");
        bgGrad.addColorStop(1, "#0A0910");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        const glowGrad = ctx.createRadialGradient(
          width / 2,
          height * 0.35,
          0,
          width / 2,
          height * 0.35,
          Math.min(width, height) * 0.65
        );
        glowGrad.addColorStop(0, "rgba(88, 65, 224, 0.45)");
        glowGrad.addColorStop(1, "rgba(88, 65, 224, 0)");
        ctx.fillStyle = glowGrad;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
        ctx.lineWidth = 1;
        const step = Math.max(30, Math.floor(Math.min(width, height) / 10));
        for (let x = 0; x < width; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        ctx.strokeStyle = "rgba(88, 65, 224, 0.3)";
        ctx.lineWidth = Math.max(2, Math.floor(width / 600));
        ctx.strokeRect(width * 0.04, height * 0.04, width * 0.92, height * 0.92);

        const baseSize = Math.max(14, Math.floor(Math.min(width, height) / 11));
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = "#FFFFFF";
        ctx.font = `bold ${Math.floor(baseSize * 1.5)}px Inter, sans-serif`;
        ctx.fillText("PineGen AI", width / 2, height / 2 - baseSize * 0.9);

        ctx.fillStyle = "#8B93FF";
        ctx.font = `600 ${Math.floor(baseSize * 0.75)}px Inter, sans-serif`;
        ctx.fillText(
          `${platformName} · ${assetName} (${width} × ${height} px)`,
          width / 2,
          height / 2 + baseSize * 0.4
        );

        ctx.fillStyle = "#9CA3AF";
        ctx.font = `500 ${Math.floor(baseSize * 0.45)}px Inter, sans-serif`;
        ctx.fillText(
          "Official Partner Asset · Pine Script v5/v6 Strategy Generator",
          width / 2,
          height / 2 + baseSize * 1.4
        );

        canvas.toBlob((blob) => {
          if (!blob) return;
          const safeName = assetName.replace(/[^a-zA-Z0-9]/g, "_");
          const safePlatform = platformName.replace(/[^a-zA-Z0-9]/g, "_");
          downloadBlob(
            blob,
            `PineGen_${safePlatform}_${safeName}_${width}x${height}.png`,
            `${platformName} ${assetName} (${width} × ${height} px)`
          );
        }, "image/png");
      }
    } catch {
      setDownloadToast(`Initiating download for ${assetName}...`);
      setTimeout(() => setDownloadToast(null), 3000);
    }
  };

  const instagramCaptions = [
    {
      id: "caption-01",
      badge: "CAPTION 01 · FEATURE HIGHLIGHT",
      body: " Don' t waste hours trying to code your trading strategies. I have been using PineGen AI to convert my ideas into working tradingview indicators in seconds. No coding experience required.  ",
      disclosure: "[Affiliate Disclosure: Link in bio is an affiliate link. I may earn a commission at no extra cost to you.]",
      filename: "PineGen_Instagram_Caption_01.txt",
    },
    {
      id: "caption-02",
      badge: "CAPTION 02 · PERSONAL STORY",
      body: " The best traders don't rely on the same basic indicators as everyone else. They construct their own. If you want to create a custom edge on TradingView without knowing Pine Script, you can use the AI tool that I'm using to create mine. ",
      disclosure: "[Affiliate Disclosure: Contains affiliate partner links.]",
      filename: "PineGen_Instagram_Caption_02.txt",
    },
    {
      id: "caption-03",
      badge: "CAPTION 03 · SOCIAL PROOF",
      body: "  This is a must - have tool for those who are using TradingView.PineGen AI generates custom Pine Scripts for you in seconds, simply by writing in plain English.More than 200,000 traders are already using it. ",
      disclosure: "[Disclosure: Affiliate partner promotion.]",
      filename: "PineGen_Instagram_Caption_03.txt",
    },
    {
      id: "caption-04",
      badge: "CAPTION 04 · TUTORIAL / CAROUSEL",
      body: "  It takes months to learn Pine Script.It takes only 30 seconds to create a working indicator using PineGen AI.Avoid the learning curve and automate your strategy building today. ",
      disclosure: "[Disclosure: Link in bio is an affiliate link.]",
      filename: "PineGen_Instagram_Caption_04.txt",
    },
    {
      id: "caption-05",
      badge: "CAPTION 05 · CALL TO ACTION",
      body: " Create personalized indicators on TradingView in seconds using AI. No coding, no debugging, only working scripts. ",
      disclosure: "[Disclosure: Link in bio is an affiliate link.]",
      filename: "PineGen_Instagram_Caption_05.txt",
    },

    {
      id: " caption-06 ",
      badge: "CAPTION 06 · PERSONAL STORY",
      body: "  This tool is a game - changer for retail traders.Now you can create complex, mistake - free TradingView strategies by simply writing your rules in plain English. ",
      disclosure: "[Disclosure: Link in bio is an affiliate link.]",
      filename: "PineGen_Instagram_Caption_06.txt",
    }

  ];


  const handleCopyCaption = (caption: (typeof instagramCaptions)[number]) => {
    const fullText = `${caption.body}\n\n${caption.disclosure}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullText);
      } else if (typeof document !== "undefined") {
        const ta = document.createElement("textarea");
        ta.value = fullText;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedKey(caption.id);
      setDownloadToast(`Copied ${caption.badge} to clipboard!`);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === caption.id ? null : curr));
      }, 2000);
      setTimeout(() => {
        setDownloadToast(null);
      }, 3000);
    } catch {
      setDownloadToast(`Copied ${caption.badge}`);
      setTimeout(() => setDownloadToast(null), 3000);
    }
  };

  const handleDownloadCaption = (caption: (typeof instagramCaptions)[number]) => {
    const content = `${caption.badge}\n\n${caption.body}\n\n${caption.disclosure}\n`;
    handleDownloadText(caption.badge, content, caption.filename);
  };



  const instagramCaptionsText = `10 READY-TO-USE INSTAGRAM CAPTIONS FOR PINEGEN AI AFFILIATES

${instagramCaptions.map((c) => `${c.badge}\n\n${c.body}\n\n${c.disclosure}`).join("\n\n----------------------------------------\n\n")}`;

  const faqs = [
    {
      q: " 1. How does the PineGen AI affiliate commission work? ",
      a: " You earn 30% on every qualifying paid referral  a new user who has never used PineGen AI before, clicks your unique affiliate link, creates an account, and completes a paid subscription within the 60-day attribution window. The commission is calculated on the subscription value and paid monthly.",
    },
    {
      q: "Do I need to know Pine Script to use PineGen AI?",
      a: " Yes. PineGen AI is built for the full range of TradingView users from retail traders with no coding knowledge to experienced developers building advanced multi-timeframe strategies. This gives you a broad audience to promote to without narrowing your content angle. ",
    },
    {
      q: " What happens to my commission if a referred user upgrades from Free to Pro after their initial signup? ",

      a: " If the referred user upgrades to a paid plan within the 60-day attribution window, you earn the full 30% commission on that upgrade. Any activity outside the 60-day window is not attributed to your link. ",
    },
    {
      q: "  Is PineGen AI a product I can genuinely stand behind when promoting it to my audience? ",
      a: " PineGen AI generates Pine Script v6 exclusively for TradingView, includes live chart preview, integrated backtesting, and chat memory for iterative strategy building features competitors like Pineify and Pine Script Wizard do not combine in one platform. As a partner you receive a complimentary Pro account to verify this firsthand before prmoting. ",
    },
    {
      q: "Can I customize the generated code?",
      a: "Yes. PineGen AI scripts are completely open and customizable. You can request changes conversationally or edit the code directly in TradingView's Pine Editor.",
    },
    {
      q: "Is my data and trading strategy kept private?",
      a: "Yes. Prompts and generated scripts are private to each user account. We never share proprietary strategy logic or trading parameters.",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8 max-w-6xl">

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Resources
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          Approved brand assets, content templates, and program documentation.
        </p>
      </div>


      {downloadToast && (
        <div className="p-3 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-xs text-[#10B981] flex items-center justify-between animate-fadeIn">
          <span className="font-medium">{downloadToast}</span>
          <button
            type="button"
            onClick={() => setDownloadToast(null)}
            className="text-white hover:underline text-[11px] font-semibold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}



      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white tracking-tight">
          Brand Assets
        </h2>

        <div className="p-2 sm:p-3 rounded-2xl bg-[#181720] border border-white/5 shadow-xs divide-y divide-white/5">

          <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                <FiImage className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  PineGen AI Logo Pack
                </h3>
                <p className="text-xs text-[#6B7280] truncate">
                  PNG + SVG · Dark & light versions · Full resolution
                </p>
              </div>
            </div>

            <a
              href="https://cms.pinegen.ai/uploads/Pine_Script_Logo_2000_x_2000_px_24478d483e.zip"
              target="_blank"
              rel="noopener noreferrer"
              download
              className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <FiDownload className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>

          <div className="p-3 sm:p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                  <IoColorPaletteOutline className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                    Brand Colors & Typography Guide
                  </h3>
                  <p className="text-xs text-[#6B7280] truncate">
                    Primary blue #3541ED · Inter font · Usage guidelines
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBrandGuide(!showBrandGuide)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 text-xs font-semibold text-white  transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {showBrandGuide ? (
                    <>
                      <FiMinus className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <FiPlus className="w-3.5 h-3.5" />
                      <span>View</span>
                    </>
                  )}
                </button>
              </div>
            </div>


            <AnimatePresence initial={false}>
              {showBrandGuide && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="rounded-2xl bg-[#0E0D16] border border-white/5 p-4 sm:p-5 space-y-6 mt-1">

                    <div className="space-y-3">
                      <p className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-wider uppercase">
                        COLORS - CLICK TO COPY HEX
                      </p>


                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                        {[
                          { name: "Primary Blue", hex: "#4B7BF5", bg: "bg-[#4B7BF5]" },
                          { name: "Light Blue", hex: "#6B96FF", bg: "bg-[#6B96FF]" },
                          { name: "Black", hex: "#000000", bg: "bg-[#000000]" },
                          { name: "Surface", hex: "#080808", bg: "bg-[#080808]" },
                        ].map((color) => {
                          const isCopied = copiedKey === color.hex;
                          return (
                            <div
                              key={color.hex}
                              onClick={() => handleCopy(color.hex, color.name)}
                              className="group rounded-xl bg-[#14131C] border border-white/5 hover:border-white/15 overflow-hidden transition-all cursor-pointer select-none"
                            >
                              <div className={`h-24 sm:h-28 w-full ${color.bg}`} />
                              <div className="p-3 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white truncate">
                                    {color.name}
                                  </p>
                                  <p className="text-[11px] text-[#6B7280] font-mono">
                                    {color.hex}
                                  </p>
                                </div>
                                <div className="text-[#6B7280] group-hover:text-white transition-colors shrink-0">
                                  {isCopied ? (
                                    <FiCheck className="w-3.5 h-3.5 text-[#10B981]" />
                                  ) : (
                                    <FiCopy className="w-3.5 h-3.5" />
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <p className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-wider uppercase">
                        TYPOGRAPHY — FONT WEIGHTS
                      </p>

                      <div className="rounded-xl bg-[#14131C] border border-white/5 divide-y divide-white/5 overflow-hidden">
                        {[
                          { label: "Body text", weight: "400 · Regular", copyVal: "400 Regular", fontClass: "font-normal text-[#D1D5DB]" },
                          { label: "Subheadings", weight: "600 · Semi Bold", copyVal: "600 Semi Bold", fontClass: "font-semibold text-white" },
                          { label: "Headings", weight: "800 · Extra Bold", copyVal: "800 Extra Bold", fontClass: "font-extrabold text-white" },
                        ].map((item) => {
                          const isCopied = copiedKey === item.copyVal;
                          return (
                            <div
                              key={item.label}
                              onClick={() => handleCopy(item.copyVal, item.label)}
                              className="p-3.5 sm:px-4 sm:py-3 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer select-none"
                            >
                              <span className="text-xs sm:text-sm text-[#9CA3AF]">
                                {item.label}
                              </span>
                              <div className="flex items-center gap-2.5">
                                <span className={`text-xs sm:text-sm ${item.fontClass}`}>
                                  {item.weight}
                                </span>
                                <span className="text-[#6B7280] hover:text-white transition-colors">
                                  {isCopied ? (
                                    <FiCheck className="w-3.5 h-3.5 text-[#10B981]" />
                                  ) : (
                                    <FiCopy className="w-3.5 h-3.5" />
                                  )}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <p className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-wider uppercase">
                        LOGO USAGE
                      </p>

                      <div
                        onClick={() => handleCopy("120px", "Minimum logo size")}
                        className="rounded-xl bg-[#14131C] border border-white/5 p-3.5 sm:px-4 sm:py-3 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer select-none"
                      >
                        <span className="text-xs sm:text-sm text-[#9CA3AF]">
                          Minimum logo size
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs sm:text-sm font-semibold text-white">
                            120px wide
                          </span>
                          <span className="text-[#6B7280] hover:text-white transition-colors">
                            {copiedKey === "120px" ? (
                              <FiCheck className="w-3.5 h-3.5 text-[#10B981]" />
                            ) : (
                              <FiCopy className="w-3.5 h-3.5" />
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>


          <div className="p-3 sm:p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                  <FiLayout className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                    Social Media Banners
                  </h3>
                  <p className="text-xs text-[#6B7280] truncate">
                    YouTube thumbnail · Instagram · Twitter sized assets
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSocialBanners(!showSocialBanners)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 text-xs font-semibold text-white   transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {showSocialBanners ? (
                    <>
                      <FiMinus className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <FiPlus className="w-3.5 h-3.5" />
                      <span>View</span>
                    </>
                  )}
                </button>
              </div>
            </div>


            <AnimatePresence initial={false}>
              {showSocialBanners && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="pt-2 space-y-3">
                    <p className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-wider uppercase">
                      PICK YOUR PLATFORM
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {PLATFORM_CARDS.map((platform) => (
                        <div
                          key={platform.id}
                          className="rounded-2xl bg-[#121118] border border-white/5 p-4 sm:p-5 flex flex-col justify-between gap-5 transition-colors hover:border-white/10"
                        >

                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-6 h-6 rounded-md ${platform.iconBg} flex items-center justify-center shrink-0`}
                            >
                              {platform.iconNode}
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-white tracking-tight">
                              {platform.name}
                            </span>
                          </div>


                          <div className="space-y-3.5">
                            {platform.assets.map((asset) => (
                              <div
                                key={asset.name}
                                className="flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-white truncate">
                                    {asset.name}
                                  </p>
                                  <p className="text-[11px] text-[#6B7280]">
                                    {asset.dimensions}
                                  </p>
                                </div>

                                {asset.url && asset.url.trim() ? (
                                  <a
                                    href={asset.url.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download
                                    onClick={() => {
                                      setDownloadToast(
                                        `Downloaded ${platform.name} ${asset.name}`
                                      );
                                      setTimeout(
                                        () => setDownloadToast(null),
                                        3500
                                      );
                                    }}
                                    className="w-8 h-8 rounded-lg bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 flex items-center justify-center text-[#9CA3AF] hover:text-white transition-colors shrink-0 cursor-pointer"
                                    title={`Download ${platform.name} ${asset.name} (${asset.dimensions})`}
                                  >
                                    <FiDownload className="w-3.5 h-3.5" />
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadPlatformAsset(
                                        platform.name,
                                        asset.name,
                                        asset.width,
                                        asset.height
                                      )
                                    }
                                    className="w-8 h-8 rounded-lg bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 flex items-center justify-center text-[#9CA3AF] hover:text-white transition-colors shrink-0 cursor-pointer"
                                    title={`Download ${platform.name} ${asset.name} (${asset.dimensions})`}
                                  >
                                    <FiDownload className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>


      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white tracking-tight">
          Content Templates
        </h2>

        <div className="p-2 sm:p-3 rounded-2xl bg-[#181720] border border-white/5 shadow-xs divide-y divide-white/5">

          <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                <FiVideo className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  YouTube Video Script Template
                </h3>
                <p className="text-xs text-[#6B7280] truncate">
                  Plug-and-play script structure for PineGen AI demo videos
                </p>
              </div>
            </div>

            <a
              href="https://cms.pinegen.ai/uploads/You_Tube_Video_script_Templates_134812d4d6.pdf"
              target="_blank"
              rel="noopener noreferrer"
              download
              className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <FiDownload className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>


          <div className="p-3 sm:p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                  <FiCamera className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                    Instagram Caption Templates
                  </h3>
                  <p className="text-xs text-[#6B7280] truncate">
                    10 ready-to-use captions with disclosure language included
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowInstagramCaptions(!showInstagramCaptions)}
                  className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  {showInstagramCaptions ? (
                    <>
                      <FiMinus className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <FiPlus className="w-3.5 h-3.5" />
                      <span>View  </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {showInstagramCaptions && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="pt-2 space-y-4">
                    <p className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] tracking-wider uppercase">
                      5 READY-TO-POST CAPTIONS — COPY OR DOWNLOAD INDIVIDUALLY
                    </p>

                    <div className="space-y-3">
                      {instagramCaptions.map((caption) => {
                        const isCopied = copiedKey === caption.id;
                        return (
                          <div
                            key={caption.id}
                            className="p-4 sm:p-5 rounded-2xl bg-[#13121d] border border-white/5 space-y-3 transition-colors hover:border-white/10"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="px-3 py-1 rounded-full bg-[#5841E0]/15 border border-[#5841E0]/30 text-[10px] sm:text-[11px] font-bold text-[#8B93FF] tracking-wider uppercase">
                                {caption.badge}
                              </span>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCopyCaption(caption)}
                                  className="px-3.5 py-1.5 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                  title="Copy caption with disclosure"
                                >
                                  {isCopied ? (
                                    <>
                                      <FiCheck className="w-3.5 h-3.5 text-[#10B981]" />
                                      <span className="text-[#10B981]">Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <FiCopy className="w-3.5 h-3.5 text-[#9CA3AF]" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDownloadCaption(caption)}
                                  className="px-3.5 py-1.5 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                  title={`Download ${caption.badge} as .txt`}
                                >
                                  <FiDownload className="w-3.5 h-3.5 text-[#9CA3AF]" />
                                  <span>Download</span>
                                </button>
                              </div>
                            </div>

                            <p className="text-xs sm:text-sm text-[#D1D5DB] leading-relaxed select-text font-normal">
                              {caption.body}
                            </p>

                            <p className="text-xs text-[#6B7280] italic">
                              Includes disclosure line - do not remove before posting.
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>


          <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                <FiShield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  Affiliate Disclosure Templates
                </h3>
                <p className="text-xs text-[#6B7280] truncate">
                  FTC-compliant disclosure copy for all video descriptions
                </p>
              </div>
            </div>

            <a
              href="https://cms.pinegen.ai/uploads/Pine_Gen_AI_Affiliate_Disclosure_Templates_docx_9248bd394e.pdf"
              target="_blank"
              rel="noopener noreferrer"
              download
              className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <FiDownload className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          </div>
        </div>
      </div>

      <div className=" space-y-3 " >
        <h2 className="text-sm font-bold text-white tracking-tight">
          Training Materials
        </h2>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-5">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                <FiBookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  User Manual
                </h3>
                <p className="text-xs text-[#6B7280] truncate">
                  Step by Step instructions to log in to PineGen AI and start using it for Pine Script code generations.
                </p>
              </div>
            </div>

            <a
              href="https://www.pinegen.ai/help-center/user-manual" target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              Click Here
            </a>

          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                <FiBookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  Platform Walkthrough Guide
                </h3>
                <p className="text-xs text-[#6B7280] truncate">
                  Complete guide to PineGen AI features, use cases, and key selling points
                </p>
              </div>
            </div>

            <a
              href="https://www.udemy.com/course/ai-trading-with-tradingview-pine-script-zero-to-pro/?couponCode=2D49436A8F29CAF0BF07"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              View Guide
            </a>

          </div>


          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#5841E0]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
                <FiHelpCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  Audience FAQ Sheet
                </h3>
                <p className="text-xs text-[#6B7280] truncate">
                  Common questions your audience will ask — and how to answer them
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFaqSection(!showFaqSection)}
                className="px-4 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                {showFaqSection ? (
                  <>
                    <FiMinus className="w-3.5 h-3.5" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <FiPlus className="w-3.5 h-3.5" />
                    <span>View  </span>
                  </>
                )}
              </button>
            </div>
          </div>


          <AnimatePresence initial={false}>
            {showFaqSection && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden pt-2 space-y-4"
              >
                <div className="flex items-center gap-4">
                  <div className="h-px bg-white/5 flex-1" />
                  <span className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider">
                    {faqs.length} QUESTIONS
                  </span>
                  <div className="h-px bg-white/5 flex-1" />
                </div>

                <div className="space-y-2">
                  {faqs.map((faq, idx) => {
                    const isOpen = openFaqIndexes.includes(idx);
                    return (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#21202c]/50 border border-white/5 overflow-hidden transition-colors hover:border-white/10"
                      >
                        <button
                          type="button"
                          onClick={() => toggleFaq(idx)}
                          className="w-full p-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <span className="text-xs sm:text-sm font-semibold text-white">
                            {faq.q}
                          </span>
                          <span className="text-[#5D6BFA] shrink-0">
                            {isOpen ? (
                              <FiX className="w-4 h-4 text-[#5D6BFA]" />
                            ) : (
                              <FiPlus className="w-4 h-4 text-[#6B7280]" />
                            )}
                          </span>
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25, ease: "easeInOut" }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 pb-4 text-xs text-[#9CA3AF] leading-relaxed border-t border-white/5 pt-3 mt-1">
                                {faq.a}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {
        walkthroughModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
            onClick={() => setWalkthroughModalOpen(false)}
          >
            <div
              className="relative w-full max-w-2xl rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-8 shadow-2xl space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <h3 className="text-lg font-bold text-white">
                  PineGen AI Platform Walkthrough & Key Selling Points
                </h3>
                <button
                  type="button"
                  onClick={() => setWalkthroughModalOpen(false)}
                  className="p-1 rounded-lg text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs text-[#D1D5DB] max-h-[65vh] overflow-y-auto pr-2 leading-relaxed custom-scrollbar">
                <div className="p-4 rounded-xl bg-[#21202c] border border-white/5 space-y-1.5">
                  <h4 className="font-bold text-white text-sm">1. Core Value Proposition</h4>
                  <p className="text-[#9CA3AF]">
                    PineGen AI allows any trader to turn natural language ideas into production-ready Pine Script v5/v6 trading strategies in under 10 seconds.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#21202c] border border-white/5 space-y-1.5">
                  <h4 className="font-bold text-white text-sm">2. Key Features to Highlight</h4>
                  <ul className="list-disc list-inside space-y-1 text-[#9CA3AF]">
                    <li>Instant syntax verification and bug-free compilation guarantee.</li>
                    <li>Pre-built strategy templates (SuperTrend, EMA Cross, RSI Divergence, Bollinger Mean Reversion).</li>
                    <li>Live TradingView chart preview directly in the browser.</li>
                    <li>1-click strategy optimization and backtesting parameter adjustments.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#21202c] border border-white/5 space-y-1.5">
                  <h4 className="font-bold text-white text-sm">3. Call to Action for Your Audience</h4>
                  <p className="text-[#9CA3AF]">
                    Emphasize that signing up through your affiliate link provides <strong>15 free bonus credits</strong> (3x the usual 5 credits) so they can test and generate full strategies at zero cost.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWalkthroughModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-[#5841E0] hover:bg-[#4732C7] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        )
      }
    </div >
  );
}
