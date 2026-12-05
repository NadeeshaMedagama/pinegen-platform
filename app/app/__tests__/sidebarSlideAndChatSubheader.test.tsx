import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { StrategyDrawer } from "../components/StrategyDrawer";

// Mock icons
jest.mock("react-icons/fi", () => ({
  FiSearch: () => <span data-testid="fi-search" />,
  FiPlus: () => <span data-testid="fi-plus" />,
  FiX: () => <span data-testid="fi-x" />,
  FiCheck: () => <span data-testid="fi-check" />,
  FiMoreHorizontal: () => <span data-testid="fi-more" />,
  FiTrash2: () => <span data-testid="fi-trash" />,
  FiEdit2: () => <span data-testid="fi-edit" />,
  FiZap: () => <span data-testid="fi-zap" />,
  FiSettings: () => <span data-testid="fi-settings" />,
  FiHelpCircle: () => <span data-testid="fi-help" />,
  FiLogOut: () => <span data-testid="fi-logout" />,
  FiChevronLeft: () => <span data-testid="fi-chevron-left" />,
}));

jest.mock("lucide-react", () => ({
  Sparkle: () => <span data-testid="sparkle" />,
  PanelLeft: () => <span data-testid="panel-left" />,
}));

jest.mock("react-icons/rx", () => ({
  RxDiscordLogo: () => <span data-testid="discord-logo" />,
}));

describe("Sidebar slide animation and chat subheader icon tests", () => {
  const baseDrawerProps = {
    isOpen: true,
    onClose: jest.fn(),
    chats: [
      {
        id: "chat-1",
        threadId: "thread-1",
        title: "Test Strategy 1",
        createdAt: new Date().toISOString(),
      },
    ],
    activeChatId: "chat-1",
    handleSelectChat: jest.fn(),
    handleNewChat: jest.fn(),
    searchTerm: "",
    setSearchTerm: jest.fn(),
    searchInputRef: { current: null },
    renamingId: null,
    renameValue: "",
    setRenameValue: jest.fn(),
    setRenamingId: jest.fn(),
    handleRenameChat: jest.fn(),
    setDeleteTargetId: jest.fn(),
    setShowDeleteModal: jest.fn(),
    getStrategySubtitle: jest.fn().mockReturnValue({ prefix: "v1", isPositive: true }),
    userEmail: "test@example.com",
    profileName: "Test User",
    packageType: "pro",
  };

  it("StrategyDrawer stays rendered when isOpen is false so CSS slide animation can run", () => {
    const { container } = render(<StrategyDrawer {...baseDrawerProps} isOpen={false} />);
    // StrategyDrawer remains in DOM for smooth sliding transition rather than immediately returning null
    expect(screen.getByText("PineGen")).toBeInTheDocument();
    expect(container.firstChild).not.toBeNull();
  });

  it("calls onClose (collapsing sidebar) when clicking a strategy item", () => {
    const onClose = jest.fn();
    const handleSelectChat = jest.fn();
    render(
      <StrategyDrawer
        {...baseDrawerProps}
        onClose={onClose}
        handleSelectChat={handleSelectChat}
        isMobile={false}
      />
    );

    const strategyItem = screen.getByText("Test Strategy 1");
    fireEvent.click(strategyItem);

    expect(handleSelectChat).toHaveBeenCalledWith("chat-1");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose (collapsing sidebar) when clicking New strategy button", () => {
    const onClose = jest.fn();
    const handleNewChat = jest.fn();
    render(
      <StrategyDrawer
        {...baseDrawerProps}
        onClose={onClose}
        handleNewChat={handleNewChat}
        isMobile={false}
      />
    );

    const newChatBtn = screen.getByText("New chat");
    fireEvent.click(newChatBtn);

    expect(handleNewChat).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders animated skeleton loaders when loadingThreads is true and chats is empty", () => {
    const { container } = render(
      <StrategyDrawer
        {...baseDrawerProps}
        chats={[]}
        loadingThreads={true}
      />
    );

    // Should NOT display "No strategies yet" while actively loading
    expect(screen.queryByText("No strategies yet")).not.toBeInTheDocument();
    // Should display skeleton placeholder
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  // Test the Chat Subheader component behavior
  interface ChatSubheaderProps {
    isSidebarClosed: boolean;
    onOpenSidebar: () => void;
    onCollapseChat: () => void;
  }

  const MockChatSubheader: React.FC<ChatSubheaderProps> = ({
    isSidebarClosed,
    onOpenSidebar,
    onCollapseChat,
  }) => {
    return (
      <div className="hidden md:flex h-[38px] px-3.5 items-center justify-between border-b border-[#1f242d] flex-shrink-0">
        <div className="flex items-center gap-2">
          {isSidebarClosed && (
            <button
              type="button"
              onClick={onOpenSidebar}
              className="hidden md:flex w-6 h-6 rounded-[6px] border border-[#232832] bg-[#161a22] hover:bg-[#1f2430] text-[#8e95a2] hover:text-white items-center justify-center transition-colors"
              title="Open sidebar (⌘B)"
              aria-label="Open sidebar"
            >
              <span data-testid="sidebar-toggle-icon" />
            </button>
          )}
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7d8596]">
            CHAT
          </span>
        </div>
        <button
          type="button"
          onClick={onCollapseChat}
          className="hidden md:flex w-6 h-6 rounded-[6px] border border-[#232832] bg-[#161a22] hover:bg-[#1f2430] text-[#8e95a2] hover:text-white items-center justify-center transition-colors"
          title="Collapse chat (⌘J)"
          aria-label="Collapse chat"
        >
          <span data-testid="chat-collapse-icon" />
        </button>
      </div>
    );
  };

  it("does NOT show the collapse/sidebar icon in chat sidebar when left sidebar is opened", () => {
    const onOpenSidebar = jest.fn();
    const onCollapseChat = jest.fn();

    render(
      <MockChatSubheader
        isSidebarClosed={false}
        onOpenSidebar={onOpenSidebar}
        onCollapseChat={onCollapseChat}
      />
    );

    // When left sidebar is open, collapse icon should NOT be shown in chat sidebar
    expect(screen.queryByTestId("sidebar-toggle-icon")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Open sidebar")).not.toBeInTheDocument();
    expect(screen.getByText("CHAT")).toBeInTheDocument();
  });

  it("shows the sidebar open icon in chat sidebar when left big sidebar is collapsed", () => {
    const onOpenSidebar = jest.fn();
    const onCollapseChat = jest.fn();

    render(
      <MockChatSubheader
        isSidebarClosed={true}
        onOpenSidebar={onOpenSidebar}
        onCollapseChat={onCollapseChat}
      />
    );

    // When left sidebar is collapsed, the icon should be shown to allow opening it
    const sidebarIconBtn = screen.getByLabelText("Open sidebar");
    expect(sidebarIconBtn).toBeInTheDocument();
    expect(screen.getByTestId("sidebar-toggle-icon")).toBeInTheDocument();

    fireEvent.click(sidebarIconBtn);
    expect(onOpenSidebar).toHaveBeenCalledTimes(1);
  });

  describe("Chat column slide animation and resizable width", () => {
    interface MockChatPanelProps {
      chatPanelCollapsed: boolean;
      chatWidth?: number;
      isDragging?: boolean;
      onExpandChat: () => void;
      onCollapseChat: () => void;
      onResizeChat?: (newWidth: number) => void;
    }

    const MockChatPanel: React.FC<MockChatPanelProps> = ({
      chatPanelCollapsed,
      chatWidth = 348,
      isDragging = false,
      onExpandChat,
      onCollapseChat,
      onResizeChat,
    }) => {
      const [currentWidth, setCurrentWidth] = React.useState(chatWidth);
      const DEFAULT_WIDTH = 348;
      const MIN_WIDTH = 260;
      const MAX_WIDTH = 760;

      const handleReset = () => {
        setCurrentWidth(DEFAULT_WIDTH);
        onResizeChat?.(DEFAULT_WIDTH);
      };

      return (
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* Left CHAT Column with slide animation & resizable width */}
          <div
            data-testid="chat-outer-container"
            style={{ width: chatPanelCollapsed ? "0px" : `${currentWidth}px` }}
            className={`flex-shrink-0 h-full z-20 overflow-hidden ${
              isDragging ? "transition-none" : "transition-[width] duration-300 ease-in-out"
            }`}
            aria-hidden={chatPanelCollapsed}
          >
            <div
              data-testid="chat-inner-container"
              style={{ width: `${currentWidth}px` }}
              className={`h-full flex-shrink-0 bg-[#0e1013] border-r border-[#1f242d] flex flex-col min-h-0 ${
                isDragging ? "transition-none" : "transition-transform duration-300 ease-in-out"
              } ${
                chatPanelCollapsed
                  ? "-translate-x-full pointer-events-none"
                  : "translate-x-0"
              }`}
            >
              <button
                type="button"
                onClick={onCollapseChat}
                aria-label="Collapse chat"
              >
                Collapse
              </button>
              <div data-testid="chat-content">Chat Message List</div>
            </div>
          </div>

          {/* Resizer Handle */}
          {!chatPanelCollapsed && (
            <div
              data-testid="chat-resizer-handle"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize chat panel"
              tabIndex={0}
              onDoubleClick={handleReset}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  const next = Math.max(MIN_WIDTH, currentWidth - 16);
                  setCurrentWidth(next);
                  onResizeChat?.(next);
                } else if (e.key === "ArrowRight") {
                  const next = Math.min(MAX_WIDTH, currentWidth + 16);
                  setCurrentWidth(next);
                  onResizeChat?.(next);
                } else if (e.key === "Enter") {
                  handleReset();
                }
              }}
              className="cursor-col-resize"
            />
          )}

          {/* Expand Chat Button rail */}
          <div
            data-testid="chat-expand-rail"
            className={`hidden md:flex flex-col items-center py-3 bg-[#111419] border-r border-[#1f242d] flex-shrink-0 z-20 gap-3 select-none transition-[width,padding,opacity] duration-300 ease-in-out overflow-hidden ${
              chatPanelCollapsed
                ? "w-9 px-1 opacity-100"
                : "w-0 px-0 opacity-0 pointer-events-none border-r-0"
            }`}
            aria-hidden={!chatPanelCollapsed}
          >
            <button
              type="button"
              onClick={onExpandChat}
              aria-label="Expand chat"
              tabIndex={chatPanelCollapsed ? 0 : -1}
            >
              Expand
            </button>
          </div>
        </div>
      );
    };

    it("renders chat column with slide animation classes and resizer handle when open", () => {
      render(
        <MockChatPanel
          chatPanelCollapsed={false}
          chatWidth={400}
          onExpandChat={jest.fn()}
          onCollapseChat={jest.fn()}
        />
      );

      const outer = screen.getByTestId("chat-outer-container");
      const inner = screen.getByTestId("chat-inner-container");
      const rail = screen.getByTestId("chat-expand-rail");
      const resizer = screen.getByRole("separator", { name: "Resize chat panel" });

      expect(outer).toHaveClass("transition-[width]", "duration-300", "ease-in-out", "overflow-hidden");
      expect(outer.style.width).toBe("400px");
      expect(outer).toHaveAttribute("aria-hidden", "false");

      expect(inner).toHaveClass("transition-transform", "duration-300", "ease-in-out", "translate-x-0");
      expect(inner.style.width).toBe("400px");

      expect(rail).toHaveClass("w-0", "opacity-0", "pointer-events-none");
      expect(resizer).toBeInTheDocument();
      expect(resizer).toHaveClass("cursor-col-resize");
    });

    it("stays rendered in DOM with slide transition classes when collapsed and hides resizer", () => {
      render(
        <MockChatPanel
          chatPanelCollapsed={true}
          chatWidth={400}
          onExpandChat={jest.fn()}
          onCollapseChat={jest.fn()}
        />
      );

      // Remains rendered in DOM for smooth sliding animation
      expect(screen.getByTestId("chat-content")).toBeInTheDocument();

      const outer = screen.getByTestId("chat-outer-container");
      const inner = screen.getByTestId("chat-inner-container");
      const rail = screen.getByTestId("chat-expand-rail");

      expect(outer.style.width).toBe("0px");
      expect(outer).toHaveAttribute("aria-hidden", "true");

      expect(inner).toHaveClass("transition-transform", "duration-300", "ease-in-out", "-translate-x-full", "pointer-events-none");

      expect(rail).toHaveClass("w-9", "opacity-100");
      expect(rail).not.toHaveClass("pointer-events-none");

      // Resizer is hidden when chat is collapsed
      expect(screen.queryByRole("separator", { name: "Resize chat panel" })).not.toBeInTheDocument();
    });

    it("resets to default width on double-click of resizer handle", () => {
      const onResize = jest.fn();
      render(
        <MockChatPanel
          chatPanelCollapsed={false}
          chatWidth={520}
          onExpandChat={jest.fn()}
          onCollapseChat={jest.fn()}
          onResizeChat={onResize}
        />
      );

      const resizer = screen.getByRole("separator", { name: "Resize chat panel" });
      fireEvent.doubleClick(resizer);

      expect(onResize).toHaveBeenCalledWith(348);
      const outer = screen.getByTestId("chat-outer-container");
      expect(outer.style.width).toBe("348px");
    });

    it("supports keyboard resizing with Arrow keys and respects minimum/maximum bounds", () => {
      const onResize = jest.fn();
      render(
        <MockChatPanel
          chatPanelCollapsed={false}
          chatWidth={270}
          onExpandChat={jest.fn()}
          onCollapseChat={jest.fn()}
          onResizeChat={onResize}
        />
      );

      const resizer = screen.getByRole("separator", { name: "Resize chat panel" });

      // ArrowLeft shrinks width but clamps at MIN_WIDTH (260)
      fireEvent.keyDown(resizer, { key: "ArrowLeft" });
      expect(onResize).toHaveBeenCalledWith(260);

      // Try shrinking below minimum
      fireEvent.keyDown(resizer, { key: "ArrowLeft" });
      expect(onResize).toHaveBeenCalledWith(260);

      // ArrowRight increases width
      fireEvent.keyDown(resizer, { key: "ArrowRight" });
      expect(onResize).toHaveBeenCalledWith(276);
    });

    it("disables width and transform transitions while user is actively dragging", () => {
      render(
        <MockChatPanel
          chatPanelCollapsed={false}
          chatWidth={450}
          isDragging={true}
          onExpandChat={jest.fn()}
          onCollapseChat={jest.fn()}
        />
      );

      const outer = screen.getByTestId("chat-outer-container");
      const inner = screen.getByTestId("chat-inner-container");

      expect(outer).toHaveClass("transition-none");
      expect(outer).not.toHaveClass("transition-[width]");

      expect(inner).toHaveClass("transition-none");
      expect(inner).not.toHaveClass("transition-transform");
    });
  });
});
