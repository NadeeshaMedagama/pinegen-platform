import { render, screen, fireEvent } from "@/src/test-utils/test-utils";
import TablePagination from "../TablePagination";

describe("TablePagination", () => {
  const defaultProps = {
    currentPage: 1,
    totalPages: 10,
    onPageChange: jest.fn(),
    totalItems: 100,
    itemsPerPage: 10,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<TablePagination {...defaultProps} />);
    expect(screen.getByText(/Showing/i)).toBeInTheDocument();
  });

  it("displays correct item range", () => {
    render(<TablePagination {...defaultProps} />);
    const elements = screen.getAllByText((content, element) => {
      return element?.textContent === "Showing 1 to 10 of 100 results";
    });
    expect(elements.length).toBeGreaterThan(0);
  });

  it("displays correct item range for middle page", () => {
    render(<TablePagination {...defaultProps} currentPage={5} />);
    const elements = screen.getAllByText((content, element) => {
      return element?.textContent === "Showing 41 to 50 of 100 results";
    });
    expect(elements.length).toBeGreaterThan(0);
  });

  it("displays correct item range for last page", () => {
    render(<TablePagination {...defaultProps} currentPage={10} />);
    const elements = screen.getAllByText((content, element) => {
      return element?.textContent === "Showing 91 to 100 of 100 results";
    });
    expect(elements.length).toBeGreaterThan(0);
  });

  it("calls onPageChange when next button is clicked", () => {
    const onPageChange = jest.fn();
    render(<TablePagination {...defaultProps} onPageChange={onPageChange} />);

    const nextButtons = screen.getAllByText(/Next/i);
    fireEvent.click(nextButtons[0]);

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("calls onPageChange when previous button is clicked", () => {
    const onPageChange = jest.fn();
    render(
      <TablePagination
        {...defaultProps}
        currentPage={2}
        onPageChange={onPageChange}
      />
    );

    const prevButtons = screen.getAllByText(/Previous/i);
    fireEvent.click(prevButtons[0]);

    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("disables previous button on first page", () => {
    render(<TablePagination {...defaultProps} currentPage={1} />);
    const prevButtons = screen.getAllByText(/Previous/i);
    prevButtons.forEach((button) => {
      expect(button.closest("button")).toBeDisabled();
    });
  });

  it("disables next button on last page", () => {
    render(<TablePagination {...defaultProps} currentPage={10} />);
    const nextButtons = screen.getAllByText(/Next/i);
    nextButtons.forEach((button) => {
      expect(button.closest("button")).toBeDisabled();
    });
  });

  it("renders page numbers correctly for first 5 pages", () => {
    render(<TablePagination {...defaultProps} currentPage={1} />);
    // Query buttons specifically to avoid matching text in "Showing 1 to 10"
    const pageButtons = screen.getAllByRole("button").filter(btn => 
      btn.textContent === "1" || btn.textContent === "2" || btn.textContent === "3" || 
      btn.textContent === "4" || btn.textContent === "5"
    );
    expect(pageButtons.length).toBeGreaterThanOrEqual(5);
  });

  it("renders page numbers correctly for middle pages", () => {
    render(<TablePagination {...defaultProps} currentPage={5} />);
    // Query buttons specifically
    const pageButtons = screen.getAllByRole("button").filter(btn => 
      ["3", "4", "5", "6", "7"].includes(btn.textContent || "")
    );
    expect(pageButtons.length).toBeGreaterThanOrEqual(5);
  });

  it("renders page numbers correctly for last 5 pages", () => {
    render(<TablePagination {...defaultProps} currentPage={10} />);
    // Query buttons specifically
    const pageButtons = screen.getAllByRole("button").filter(btn => 
      ["6", "7", "8", "9", "10"].includes(btn.textContent || "")
    );
    expect(pageButtons.length).toBeGreaterThanOrEqual(5);
  });

  it("highlights current page", () => {
    render(<TablePagination {...defaultProps} currentPage={3} />);
    // Find the button with text "3"
    const pageButtons = screen.getAllByRole("button").filter(btn => btn.textContent === "3");
    const currentPageButton = pageButtons[0];
    expect(currentPageButton).toHaveClass("bg-[#1AADCF]");
  });

  it("calls onPageChange when page number is clicked", () => {
    const onPageChange = jest.fn();
    render(
      <TablePagination
        {...defaultProps}
        currentPage={1}
        onPageChange={onPageChange}
      />
    );

    // Find the button with text "3"
    const pageButtons = screen.getAllByRole("button").filter(btn => btn.textContent === "3");
    const page3Button = pageButtons[0];
    fireEvent.click(page3Button);

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("handles totalPages less than 5", () => {
    render(
      <TablePagination {...defaultProps} totalPages={3} totalItems={30} />
    );
    // Query buttons specifically
    const pageButtons = screen.getAllByRole("button").filter(btn => 
      btn.textContent === "1" || btn.textContent === "2" || btn.textContent === "3"
    );
    expect(pageButtons.length).toBeGreaterThanOrEqual(3);
  });

  it("handles single page correctly", () => {
    render(
      <TablePagination
        {...defaultProps}
        currentPage={1}
        totalPages={1}
        totalItems={5}
      />
    );
    // Use function matcher for text split across elements
    const elements = screen.getAllByText((content, element) => {
      return element?.textContent === "Showing 1 to 5 of 5 results";
    });
    expect(elements.length).toBeGreaterThan(0);
    // Query button specifically
    const pageButton = screen.getAllByRole("button").find(btn => btn.textContent === "1");
    expect(pageButton).toBeInTheDocument();
  });

  it("calculates end item correctly when items don't fill last page", () => {
    render(
      <TablePagination
        {...defaultProps}
        currentPage={10}
        totalPages={10}
        totalItems={95}
        itemsPerPage={10}
      />
    );
    // The text appears in both mobile and desktop views, so use getAllByText
    const elements = screen.getAllByText((content, element) => {
      return element?.textContent === "Showing 91 to 95 of 95 results";
    });
    expect(elements.length).toBeGreaterThan(0);
  });
});
