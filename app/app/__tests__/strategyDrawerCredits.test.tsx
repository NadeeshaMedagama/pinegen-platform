import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { StrategyDrawer } from "../components/StrategyDrawer";

// Mock framer-motion
jest.mock("framer-motion", () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        return ({ children, ...props }: any) => {
          const Tag = prop as any;
          return <Tag {...props}>{children}</Tag>;
        };
      },
    }
  ),
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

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
}));

jest.mock("lucide-react", () => ({
  Sparkle: () => <span data-testid="sparkle" />,
  PanelLeft: () => <span data-testid="panel-left" />,
}));

jest.mock("react-icons/rx", () => ({
  RxDiscordLogo: () => <span data-testid="discord-logo" />,
}));

describe("StrategyDrawer credits display", () => {
  const baseProps = {
    isOpen: true,
    onClose: jest.fn(),
    chats: [],
    activeChatId: null,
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

  it("formats remaining credits and chat counts in compact footer line", () => {
    render(
      <StrategyDrawer
        {...baseProps}
        remainingCredits={492}
        totalAvailableCredits={500}
        currentThreadCount={23}
        threadLimit={20}
      />
    );

    expect(screen.getByText(/492 credits · 23 \/ 20 chats/)).toBeInTheDocument();
  });

  it("rounds fractional remaining credits in compact footer line", () => {
    render(
      <StrategyDrawer
        {...baseProps}
        remainingCredits={14.925}
        totalAvailableCredits={50}
        currentThreadCount={5}
        threadLimit={20}
      />
    );

    expect(screen.getByText(/15 credits · 5 \/ 20 chats/)).toBeInTheDocument();
  });

  it("shows Unlimited credits when credits are unlimited", () => {
    render(
      <StrategyDrawer
        {...baseProps}
        remainingCredits={100000}
        totalAvailableCredits={100000}
      />
    );

    expect(screen.getByText(/Unlimited credits/)).toBeInTheDocument();
  });
});
