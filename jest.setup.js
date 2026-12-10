// Suppress Mongoose warnings about test environment - must be set before any imports
process.env.SUPPRESS_JEST_WARNINGS = "true";

// Learn more: https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom";

// Suppress console methods during tests to reduce noise
// These are expected from error-handling tests but clutter the output
// Store original methods in case tests need to verify console output
global.consoleOriginal = {
  error: console.error,
  warn: console.warn,
  log: console.log,
};

// Suppress all console output globally during tests
// Individual tests can restore them via global.consoleOriginal if needed
console.error = jest.fn();
console.warn = jest.fn();
console.log = jest.fn();

// Polyfill for TextEncoder/TextDecoder (needed for mongoose)
if (typeof global.TextEncoder === "undefined") {
  const { TextEncoder, TextDecoder } = require("util");
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

// Polyfill for TextEncoder/TextDecoder (needed for mongoose)
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Mock Next.js Request/Response for server-side tests
if (typeof global.Request === "undefined") {
  global.Request = class Request {
    constructor(input, init = {}) {
      this.url = typeof input === "string" ? input : input.url;
      this.method = init.method || "GET";
      this.headers = new Map(Object.entries(init.headers || {}));
      this.body = init.body || null;
    }
    get headers() {
      return {
        get: (name) => {
          const header = Array.from(this.headers.entries()).find(
            ([key]) => key.toLowerCase() === name.toLowerCase()
          );
          return header ? header[1] : null;
        },
      };
    }
  };
}

if (typeof global.Response === "undefined") {
  global.Response = class Response {
    constructor(body, init = {}) {
      this.body = body;
      this.status = init.status || 200;
      this.statusText = init.statusText || "OK";
      this.headers = new Map(Object.entries(init.headers || {}));
    }
    async json() {
      return typeof this.body === "string" ? JSON.parse(this.body) : this.body;
    }
    async text() {
      return typeof this.body === "string"
        ? this.body
        : JSON.stringify(this.body);
    }
    get ok() {
      return this.status >= 200 && this.status < 300;
    }
    static json(data, init = {}) {
      return new Response(JSON.stringify(data), {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...init.headers,
        },
      });
    }
  };
}

// Mock NextResponse
jest.mock("next/server", () => ({
  NextRequest: class NextRequest {
    constructor(input, init = {}) {
      const urlString =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      this.url = urlString;
      this.nextUrl = new URL(urlString);
      this.method = init.method || "GET";
      this._headers = new Map(Object.entries(init.headers || {}));
      this.body = init.body || null;
    }
    get headers() {
      return {
        get: (name) => {
          const header = Array.from(this._headers.entries()).find(
            ([key]) => key.toLowerCase() === name.toLowerCase()
          );
          return header ? header[1] : null;
        },
      };
    }
    async json() {
      if (!this.body) {
        throw new Error("Body is not available");
      }
      return typeof this.body === "string" ? JSON.parse(this.body) : this.body;
    }
  },
  NextResponse: {
    json: (data, init = {}) => {
      const response = new Response(JSON.stringify(data), {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...init.headers,
        },
      });
      Object.defineProperty(response, "status", {
        value: init.status || 200,
        writable: false,
      });
      response.headers.append = function (name, value) {
        this.headers.set(name, value);
      };
      return response;
    },
    redirect: (url, init = {}) => {
      const location =
        typeof url === "string" ? url : url instanceof URL ? url.toString() : String(url);
      const headerStore = new Map([["location", location]]);
      const headers = {
        get: (name) => headerStore.get(name.toLowerCase()) ?? null,
        set: (name, value) => headerStore.set(name.toLowerCase(), value),
        append: (name, value) => {
          const key = name.toLowerCase();
          const existing = headerStore.get(key);
          headerStore.set(key, existing ? `${existing}, ${value}` : value);
        },
      };
      return { status: init.status || 307, headers };
    },
    next: () => {
      const headerStore = new Map();
      const headers = {
        get: (name) => headerStore.get(name.toLowerCase()) ?? null,
        set: (name, value) => headerStore.set(name.toLowerCase(), value),
        append: (name, value) => {
          const key = name.toLowerCase();
          const existing = headerStore.get(key);
          headerStore.set(key, existing ? `${existing}, ${value}` : value);
        },
      };
      return { status: 200, headers };
    },
  },
}));

// Mock next-intl to avoid ES module parsing issues
jest.mock("next-intl", () => ({
  NextIntlClientProvider: ({ children }) => children,
  useTranslations: (namespace) => {
    // Mock translation data structure matching the component's usage
    const translations = {
      FAQ: {
        title: "Frequently Asked Questions",
        description: "Find answers to common questions",
        items: {
          noCoding: {
            question: "Do I need coding knowledge?",
            answer: "No, you don't need any coding knowledge.",
          },
          strategies: {
            question: "Can I create trading strategies?",
            answer: "Yes, you can create various trading strategies.",
          },
          compatibility: {
            question: "Is it compatible with TradingView?",
            answer: "Yes, it is fully compatible with TradingView.",
          },
          backtest: {
            question: "Can I backtest strategies?",
            answer: "Yes, you can backtest your strategies.",
          },
          free: {
            question: "Is there a free plan?",
            answer: "Yes, we offer a free plan with limited features.",
          },
          security: {
            question: "Is my data secure?",
            answer: "Yes, we take data security seriously.",
          },
          export: {
            question: "Can I export my code?",
            answer: "Yes, you can export your generated code.",
          },
        },
      },
    };

    // Return a function that handles nested keys like 'items.noCoding.question'
    return (key) => {
      const namespaceData = translations[namespace];
      if (!namespaceData) return key;

      // Handle nested keys by splitting and traversing the object
      const keys = key.split(".");
      let value = namespaceData;
      for (const k of keys) {
        if (value && typeof value === "object" && k in value) {
          value = value[k];
        } else {
          return key; // Return key if not found
        }
      }
      return typeof value === "string" ? value : key;
    };
  },
  useFormatter: () => ({
    dateTime: (value) => value.toISOString(),
    number: (value) => value.toString(),
  }),
}));

// Mock Next.js router
jest.mock("next/navigation", () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
      pathname: "/",
      query: {},
      asPath: "/",
      route: "/",
    };
  },
  usePathname() {
    return "/";
  },
  useSearchParams() {
    return new URLSearchParams();
  },
  useParams() {
    return {};
  },
}));

// Mock Next.js Image component
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

// Mock Next.js Link component
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }) => {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
}));

// Mock framer-motion to avoid animation issues in tests
// Filter out animation props that React doesn't recognize on DOM elements
const filterAnimationProps = (props) => {
  const {
    initial,
    animate,
    exit,
    transition,
    whileInView,
    whileHover,
    whileFocus,
    whileTap,
    whileDrag,
    viewport,
    layout,
    layoutId,
    layoutDependency,
    layoutRoot,
    drag,
    dragConstraints,
    dragElastic,
    dragMomentum,
    dragPropagation,
    dragDirectionLock,
    dragTransition,
    onDrag,
    onDragStart,
    onDragEnd,
    ...domProps
  } = props;
  return domProps;
};

jest.mock("framer-motion", () => {
  const React = require("react");
  
  const motionComponents = {
    div: React.forwardRef(({ children, ...props }, ref) => {
      const filtered = filterAnimationProps(props);
      return React.createElement("div", { ...filtered, ref }, children);
    }),
    span: React.forwardRef(({ children, ...props }, ref) => {
      const filtered = filterAnimationProps(props);
      return React.createElement("span", { ...filtered, ref }, children);
    }),
    button: React.forwardRef(({ children, ...props }, ref) => {
      const filtered = filterAnimationProps(props);
      return React.createElement("button", { ...filtered, ref }, children);
    }),
    section: React.forwardRef(({ children, ...props }, ref) => {
      const filtered = filterAnimationProps(props);
      return React.createElement("section", { ...filtered, ref }, children);
    }),
  };

  return {
    motion: motionComponents,
    m: motionComponents,
    LazyMotion: ({ children }) => <>{children}</>,
    domAnimation: {},
    AnimatePresence: ({ children }) => <>{children}</>,
  };
});

// Mock lucide-react icons
jest.mock("lucide-react", () => ({
  Plus: ({ size, className, ...props }) => (
    <svg
      data-testid="plus-icon"
      width={size || 16}
      height={size || 16}
      className={className}
      {...props}
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Minus: ({ size, className, ...props }) => (
    <svg
      data-testid="minus-icon"
      width={size || 16}
      height={size || 16}
      className={className}
      {...props}
    >
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  CircleChevronDown: ({ size, className, ...props }) => (
    <svg data-testid="circle-chevron-down-icon" width={size || 16} height={size || 16} className={className} {...props} />
  ),
  CircleChevronUp: ({ size, className, ...props }) => (
    <svg data-testid="circle-chevron-up-icon" width={size || 16} height={size || 16} className={className} {...props} />
  ),
}));

// Mock @headlessui/react
jest.mock("@headlessui/react", () => {
  const React = require("react");

  const ListboxButton = React.forwardRef(
    ({ children, onClick, ...props }, ref) => {
      return React.createElement(
        "button",
        {
          onClick: (e) => {
            if (onClick) onClick(e);
          },
          ref,
          ...props,
        },
        typeof children === "function" ? children({ open: false }) : children
      );
    }
  );
  ListboxButton.displayName = "ListboxButton";

  const ListboxOptions = ({ children, static: staticProp, ...props }) =>
    React.createElement("div", { ...props }, children);

  const ListboxOption = ({ children, value, ...props }) => {
    const renderFn = typeof children === "function" ? children : () => children;
    return React.createElement(
      "div",
      {
        onClick: () => {
          // onChange would be called here in real implementation
        },
        "data-value": value,
        ...props,
      },
      renderFn({ selected: false, active: false })
    );
  };

  const ListboxComponent = ({ children, value, onChange, disabled }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const handleChange = (newValue) => {
      if (onChange) onChange(newValue);
      setIsOpen(false);
    };

    // Listbox children is a function that receives render props
    if (typeof children === "function") {
      return children({ open: isOpen, close: () => setIsOpen(false) });
    }
    return React.createElement("div", null, children);
  };

  // Attach sub-components as properties
  ListboxComponent.Button = ListboxButton;
  ListboxComponent.Options = ListboxOptions;
  ListboxComponent.Option = ListboxOption;

  return {
    Listbox: ListboxComponent,
  };
});

// Mock react-icons
jest.mock("react-icons/fi", () => ({
  FiCode: ({ className, ...props }) => (
    <svg data-testid="fi-code" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
  FiTool: ({ className, ...props }) => (
    <svg data-testid="fi-tool" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
  FiBookOpen: ({ className, ...props }) => (
    <svg data-testid="fi-book-open" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
  FiHelpCircle: ({ className, ...props }) => (
    <svg data-testid="fi-help-circle" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
  FiMessageCircle: ({ className, ...props }) => (
    <svg data-testid="fi-message-circle" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
  FiCheck: ({ className, ...props }) => (
    <svg data-testid="fi-check" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
  FiChevronDown: ({ className, ...props }) => (
    <svg data-testid="fi-chevron-down" className={className} {...props}>
      <path d="M8 18L18 8M8 8l10 10" />
    </svg>
  ),
}));

// Mock browser-only window APIs only in DOM test environments (skip in @jest-environment node)
if (typeof window !== "undefined") {
  // Mock window.matchMedia
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
}

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  takeRecords() {
    return [];
  }
  unobserve() {}
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

if (typeof window !== "undefined") {
  // Mock window.scrollTo
  window.scrollTo = jest.fn();

  // Mock window.getComputedStyle
  window.getComputedStyle = jest.fn(() => ({
    getPropertyValue: jest.fn(() => ""),
  }));
}

// Setup MSW (Mock Service Worker) for API mocking
// Note: MSW is optional - tests will work without it
// MSW setup is deferred to avoid blocking Jest initialization
let mswServer = null;

// Try to load MSW server (non-blocking)
try {
  // Use require with a try-catch to handle ES module issues gracefully
  const mswModule = require("./src/mocks/server");
  mswServer = mswModule?.server || mswModule?.default?.server;
} catch (error) {
  // MSW not available or not set up - tests can still run
  // This is expected if mocks aren't configured yet
}

if (mswServer && typeof mswServer.listen === "function") {
  // Establish API mocking before all tests
  beforeAll(() => {
    mswServer.listen({ onUnhandledRequest: "warn" });
  });

  // Reset any request handlers that we may add during the tests
  afterEach(() => {
    if (typeof mswServer.resetHandlers === "function") {
      mswServer.resetHandlers();
    }
  });

  // Clean up after the tests are finished
  afterAll(() => {
    if (typeof mswServer.close === "function") {
      mswServer.close();
    }
  });
}
