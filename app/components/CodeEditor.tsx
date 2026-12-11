"use client";

import React, { useState, useRef, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { useTradingView } from "../context/TradingViewContext";
import { FaTerminal } from "react-icons/fa6";
import { FaCopy } from "react-icons/fa";

const defaultCode = `//@version=5
indicator("Relative Strength Index (RSI)", overlay=false)

// === Inputs ===
rsiLength = input.int(14, title="RSI Length")
overbought = input.int(70, title="Overbought Level")
oversold = input.int(30, title="Oversold Level")
src = input.source(close, title="Source")

// === RSI Calculation ===
rsiValue = ta.rsi(src, rsiLength)

// === Plot RSI ===
plot(rsiValue, title="RSI", color=color.purple, linewidth=2)
hline(overbought, "Overbought", color=color.red, linestyle=hline.style_dashed)
hline(oversold, "Oversold", color=color.green, linestyle=hline.style_dashed)
hline(50, "Middle Line", color=color.gray, linestyle=hline.style_dotted)

// === Background Highlights ===
bgcolor(rsiValue > overbought ? color.new(color.red, 85) :
       rsiValue < oversold ? color.new(color.green, 85) : na)

`;

interface TerminalLog {
  timestamp: string;
  message: string;
}

interface CodeEditorProps {
  consoleMessages: string[];
  code?: string;
  streaming?: boolean;
  streamingStage?: "generating" | "compiling" | null;
  streamingSuccess?: boolean;
  userIp?: string | null;
  userEmail?: string | null;
}

const CodeEditor: React.FC<CodeEditorProps> = ({
  consoleMessages,
  code: externalCode,
  streaming,
  streamingStage,
  streamingSuccess,
  userIp,
  userEmail,
}) => {
  const [code, setCode] = useState(externalCode || defaultCode);
  const [isCompiling, setIsCompiling] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [hasNewLogs, setHasNewLogs] = useState(false);
  const [lastAppliedCode, setLastAppliedCode] = useState(defaultCode);
  const lastChangeRef = useRef<{ line: number; content: string } | null>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);
  const { applyScript, isChartReady } = useTradingView();
  const [terminalHeight, setTerminalHeight] = useState(150);
  const terminalRef = useRef<HTMLDivElement>(null);
  const isResizingRef = useRef(false);
  const [copyTooltip, setCopyTooltip] = useState("Copy");
  const [showTooltip, setShowTooltip] = useState(false);
  const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const processedConsoleMessagesRef = useRef<string>("");

  // Initialize terminal logs on client side only
  useEffect(() => {
    setTerminalLogs([
      {
        timestamp: new Date().toLocaleTimeString(),
        message: "Terminal is opened",
      },
    ]);
  }, []);

  // Update terminal logs when console messages change
  // Use a ref to track processed messages to prevent infinite loops
  useEffect(() => {
    if (!consoleMessages || consoleMessages.length === 0) return;

    // Create a stable string representation of the messages for comparison
    const messagesKey = JSON.stringify(consoleMessages);

    // Only process if this is a new set of messages (not already processed)
    if (messagesKey !== processedConsoleMessagesRef.current) {
      processedConsoleMessagesRef.current = messagesKey;

      const newLogs = consoleMessages.map((message) => ({
        timestamp: new Date().toLocaleTimeString(),
        message: message.toString(),
      }));
      setTerminalLogs((prev) => [...prev, ...newLogs]);
      setHasNewLogs(true);
    }
  }, [consoleMessages]);

  const addTerminalLog = (message: string) => {
    const newLog = {
      timestamp: new Date().toLocaleTimeString(),
      message,
    };
    setTerminalLogs((prev) => [...prev, newLog]);
    if (!showTerminal) {
      setHasNewLogs(true);
    }
  };

  // Auto-scroll to bottom when new logs are added or terminal is opened
  useEffect(() => {
    const scrollToBottom = () => {
      if (showTerminal && terminalEndRef.current) {
        const terminalContainer = terminalEndRef.current.parentElement;
        if (terminalContainer) {
          terminalContainer.scrollTop = terminalContainer.scrollHeight;
        }
      }
    };
    const timeoutId = setTimeout(scrollToBottom, 50);
    return () => clearTimeout(timeoutId);
  }, [terminalLogs, showTerminal]);

  // Reset new logs indicator when terminal is opened
  useEffect(() => {
    if (showTerminal) {
      setHasNewLogs(false);
    }
  }, [showTerminal]);

  const handleCodeChange = (value: string | undefined) => {
    const newCode = value || "";
    setCode(newCode);
    setHasChanges(newCode !== lastAppliedCode);

    // Detect which line was changed
    const newLines = newCode.split("\n");
    const oldLines = code.split("\n");

    for (let i = 0; i < Math.max(newLines.length, oldLines.length); i++) {
      if (newLines[i] !== oldLines[i]) {
        const lineNumber = i + 1;
        const content = newLines[i] || "";

        // Only log if it's a different change from the last one
        if (
          !lastChangeRef.current ||
          lastChangeRef.current.line !== lineNumber ||
          lastChangeRef.current.content !== content
        ) {
          lastChangeRef.current = { line: lineNumber, content };

          // Log meaningful changes (not just whitespace)
          if (content.trim() && content !== oldLines[i]) {
            if (content.includes("//")) {
              addTerminalLog(`Added comment at line ${lineNumber}`);
            } else if (content.includes("=")) {
              addTerminalLog(`Modified variable at line ${lineNumber}`);
            } else if (content.includes("plot") || content.includes("hline")) {
              addTerminalLog(`Modified indicator plot at line ${lineNumber}`);
            } else {
              addTerminalLog(`Modified line ${lineNumber}`);
            }
          }
        }
        break;
      }
    }
  };

  const handleCompile = async () => {
    setIsCompiling(true);
    addTerminalLog("Compiling script...");

    try {
      // Basic syntax validation
      if (!code.includes("indicator(")) {
        throw new Error("Missing indicator declaration");
      }

      await applyScript(code);
      setLastAppliedCode(code); // Update the last successfully applied code
      setHasChanges(false);
      addTerminalLog("✓ Script successfully compiled and applied");
    } catch (error: any) {
      console.error("Failed to apply script:", error);
      if (error.message.includes("indicator")) {
        addTerminalLog("✗ Error: Invalid indicator declaration");
      } else if (error.message.includes("syntax")) {
        addTerminalLog("✗ Error: Syntax error in script");
      } else {
        addTerminalLog(`✗ Error: ${error.message || "Failed to apply script"}`);
      }
    } finally {
      setIsCompiling(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard
      .writeText(code)
      .then(async () => {
        addTerminalLog("✓ Code copied to clipboard");
        // Check if feedback already exists for this user (by IP or email)
        let shouldShowFeedback = true;
        try {
          const checkRes = await fetch("/api/copy-feedback/check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ip: userIp, email: userEmail }),
          });
          console.log(checkRes);
          const checkData = await checkRes.json();
          if (
            checkData &&
            (checkData.showFeedback === false || checkData.recordId)
          ) {
            // Feedback already exists, do not set flag or call feedback API
            shouldShowFeedback = false;
          }
        } catch (err) {
          // If check fails, default to showing feedback
          shouldShowFeedback = true;
        }
        if (shouldShowFeedback) {
          localStorage.setItem("showFeedbackOnReturn", "true");
          await fetch("/api/copy-feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: userEmail }),
          });
        }
        setCopyTooltip("Copied!");
        setShowTooltip(true);
        if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = setTimeout(() => {
          setCopyTooltip("Copy");
          setShowTooltip(false);
        }, 1500);
      })
      .catch((err) => {
        addTerminalLog("✗ Failed to copy code");
        setCopyTooltip("Failed to copy");
        setShowTooltip(true);
        if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = setTimeout(() => {
          setCopyTooltip("Copy");
          setShowTooltip(false);
        }, 1500);
        console.error("Failed to copy:", err);
      });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current || !terminalRef.current) return;

      const terminalRect = terminalRef.current.getBoundingClientRect();
      const newHeight = terminalRect.bottom - e.clientY;

      if (newHeight >= 80 && newHeight <= 300) {
        setTerminalHeight(newHeight);
      }
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      document.body.style.cursor = "default";
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const startResizing = () => {
    isResizingRef.current = true;
    document.body.style.cursor = "row-resize";
  };

  // Keep terminal content updated even when closed
  const terminalContent = (
    <div className="h-full overflow-y-auto space-y-1 no-scrollbar">
      {terminalLogs.map((log, index) => (
        <div
          key={index}
          className="text-white text-left opacity-90 whitespace-pre-wrap break-words"
        >
          <span className="text-[#666666]">{log.timestamp}</span> {log.message}
        </div>
      ))}
      <div ref={terminalEndRef} style={{ float: "left", clear: "both" }} />
    </div>
  );

  // Count the number of new logs since terminal was last opened
  const newLogsCount = hasNewLogs ? terminalLogs.length : 0;

  // Update code when external code prop changes
  useEffect(() => {
    setCode(externalCode ?? "");
    setLastAppliedCode(externalCode ?? "");
    // addTerminalLog('Received new code from generator');
  }, [externalCode]);

  return (
    <div className="w-full max-w-[1443px] mt-4 sm:mt-6">
      <div className="border border-[#333333] rounded-[20px] bg-[#161515] p-2 sm:p-3 md:p-5 relative">
        <div className="flex flex-col">
          {/* Streaming overlay */}
          {streaming && !streamingSuccess && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black bg-opacity-40 pointer-events-none rounded-[20px]">
              <div className="flex flex-col items-center">
                <span className="text-white/90 font-medium text-base mt-2">
                  {streamingStage === "compiling"
                    ? "Compiling code..."
                    : "Generating code..."}
                </span>
              </div>
            </div>
          )}
          {streamingSuccess && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black bg-opacity-40 pointer-events-none rounded-[20px]">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500 mb-2">
                  <svg
                    className="w-6 h-6 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <span className="text-green-200 font-semibold text-base animate-fade-in">
                  Code generated and compiled successfully!
                </span>
              </div>
            </div>
          )}
          {/* Editor Section */}
          <div className="h-[55vh] sm:h-[200px] md:h-[250px] rounded-lg overflow-hidden border border-[#333333] bg-[#1E1E1E] relative">
            <Editor
              height="100%"
              defaultLanguage="pine"
              theme="vs-dark"
              value={code}
              onChange={handleCodeChange}
              options={{
                minimap: { enabled: false },
                fontSize: 12,
                scrollBeyondLastLine: false,
                roundedSelection: false,
                padding: { top: 8 },
                lineNumbers: "on",
                glyphMargin: false,
                folding: true,
                lineDecorationsWidth: 0,
                lineNumbersMinChars: 3,
              }}
            />
            {/* Copy Button */}
            <div className="absolute top-2 right-2" style={{ zIndex: 1000 }}>
              <div className="relative">
                <button
                  onClick={handleCopyCode}
                  id="copyCode"
                  className="p-1 rounded-md bg-[#2A2A2A] hover:bg-[#3A3A3A] text-white hover:text-white transition-all duration-200 flex items-center gap-1 text-xs"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                >
                  <span className="hidden xs:inline text-xs">Copy</span>
                  <FaCopy className="w-3 h-3" />
                </button>
                {showTooltip && (
                  <span
                    className="absolute"
                    style={{
                      top: "2em",
                      right: 0,
                      background: "black",
                      color: "white",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      whiteSpace: "nowrap",
                      zIndex: 99999,
                    }}
                  >
                    {copyTooltip}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Terminal Toggle Button with New Logs Indicator */}
          <div className="flex items-center mt-2 px-1 py-1 bg-[#1E1E1E] border border-[#333333] rounded-lg relative">
            <button
              onClick={() => setShowTerminal(!showTerminal)}
              className="inline-flex items-center justify-center w-6 text-[#666666] hover:text-white transition-colors relative"
              title={
                hasNewLogs
                  ? "Show terminal (new logs available)"
                  : "Toggle terminal"
              }
            >
              <FaTerminal
                className={`w-3 h-3 ${hasNewLogs ? "text-[#00CA4E]" : ""}`}
              />

              {/* Notification badge for new logs */}
              {hasNewLogs && (
                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00CA4E] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00CA4E]"></span>
                </span>
              )}
            </button>

            {/* Terminal status message */}
            {hasNewLogs && !showTerminal && (
              <span className="text-[#00CA4E] text-xs ml-2">
                New logs available
              </span>
            )}
          </div>

          {/* Terminal Section - Always render but conditionally show/hide */}
          <div
            ref={terminalRef}
            className={`absolute left-2 sm:left-3 right-2 sm:right-3 bottom-[40px] sm:bottom-[50px] rounded-lg overflow-hidden border border-[#333333] bg-[#1E1E1E] transition-all duration-200 ${
              showTerminal
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none transform translate-y-4"
            }`}
            style={{ height: terminalHeight }}
          >
            {/* Resize Handle */}
            <div
              className="absolute top-0 left-0 right-0 h-1 cursor-row-resize hover:bg-[#666666] transition-colors"
              onMouseDown={startResizing}
            />

            {/* Terminal Content */}
            <div className="h-full p-2 font-mono text-xs text-white overflow-hidden">
              {terminalContent}
            </div>
          </div>

          {/* Apply Button */}
          <button
            onClick={handleCompile}
            disabled={isCompiling}
            className="absolute bottom-2 right-2 sm:right-3 px-2 sm:px-3 py-1 rounded-md bg-gradient-to-r from-[#2C7EF8] via-[#A146E6] to-[#F63689] text-white text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isCompiling ? "Applying..." : "Apply to chart"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CodeEditor;
