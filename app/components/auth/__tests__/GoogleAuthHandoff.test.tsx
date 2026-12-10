import { act, render, waitFor } from "@/src/test-utils/test-utils";
import GoogleAuthPage from "@/app/auth/google/page";
import GoogleAuthCompletePage from "@/app/auth/google/complete/page";
import GoogleIdentitySignIn from "../GoogleIdentitySignIn";

let mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
}));

jest.mock("@/app/utils/config", () => ({
  __esModule: true,
  default: () => ({ GOOGLE_CLIENT_ID: "test-google-client-id" }),
}));

type GsiCallback = (response: { credential?: string }) => void;

let latestCredentialCallback: GsiCallback | undefined;

function installGoogleSdkMock() {
  const renderButton = jest.fn();
  const prompt = jest.fn();

  Object.defineProperty(window, "google", {
    configurable: true,
    value: {
      accounts: {
        id: {
          initialize: jest.fn((options: { callback: GsiCallback }) => {
            latestCredentialCallback = options.callback;
          }),
          renderButton,
          prompt,
        },
      },
    },
  });

  return {
    renderButton,
    prompt,
    getCredentialCallback: () => latestCredentialCallback,
  };
}

function submittedForm() {
  return document.querySelector(
    'form[action="/api/auth/google"]',
  ) as HTMLFormElement | null;
}

function formField(form: HTMLFormElement, name: string) {
  return form.querySelector(`input[name="${name}"]`) as HTMLInputElement | null;
}

describe("Google auth handoff", () => {
  beforeEach(() => {
    jest.useRealTimers();
    mockSearchParams = new URLSearchParams();
    document.body.innerHTML = "";
    localStorage.clear();

    Object.defineProperty(window.HTMLFormElement.prototype, "submit", {
      configurable: true,
      value: jest.fn(),
    });

    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: {
        randomUUID: () => "attempt-123",
      },
    });

    jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({
        width: 384,
        height: 48,
        top: 0,
        right: 384,
        bottom: 48,
        left: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    delete (window as unknown as { google?: unknown }).google;
  });

  it("uses the completion bridge returnUrl for embedded iframe auth", async () => {
    const google = installGoogleSdkMock();

    render(
      <GoogleIdentitySignIn
        postAuthReturnPath="/pricing?plan=pro&billing=yearly"
        onBusyChange={jest.fn()}
        onFlowError={jest.fn()}
        onAttemptRegistered={jest.fn()}
        embedSessionInIframe
      />,
    );

    await waitFor(() => {
      expect(google.getCredentialCallback()).toBeDefined();
    });

    act(() => {
      google.getCredentialCallback()?.({ credential: "credential-token" });
    });

    const form = submittedForm();
    expect(form).toBeInTheDocument();
    expect(form?.target).toBe("google-auth-session-iframe");
    expect(formField(form!, "returnUrl")?.value).toBe(
      `/auth/google/complete?returnUrl=${encodeURIComponent(
        "/pricing?plan=pro&billing=yearly",
      )}&attemptId=attempt-123`,
    );
  });

  it("uses the final return path for non-iframe embedded auth", async () => {
    const google = installGoogleSdkMock();

    render(
      <GoogleIdentitySignIn
        postAuthReturnPath="/app"
        onBusyChange={jest.fn()}
        onFlowError={jest.fn()}
        onAttemptRegistered={jest.fn()}
        embedSessionInIframe={false}
      />,
    );

    await waitFor(() => {
      expect(google.getCredentialCallback()).toBeDefined();
    });

    act(() => {
      google.getCredentialCallback()?.({ credential: "credential-token" });
    });

    const form = submittedForm();
    expect(form).toBeInTheDocument();
    expect(form?.target).toBe("");
    expect(formField(form!, "returnUrl")?.value).toBe("/app");
  });

  it("keeps standalone /auth/google submissions on the completion bridge", async () => {
    const google = installGoogleSdkMock();
    mockSearchParams = new URLSearchParams({
      returnUrl: "/app",
      attemptId: "standalone-attempt",
    });

    render(<GoogleAuthPage />);

    await waitFor(() => {
      expect(google.getCredentialCallback()).toBeDefined();
    });

    act(() => {
      google.getCredentialCallback()?.({ credential: "credential-token" });
    });

    const form = submittedForm();
    expect(form).toBeInTheDocument();
    expect(formField(form!, "returnUrl")?.value).toBe(
      "/auth/google/complete?returnUrl=%2Fapp&attemptId=standalone-attempt",
    );
  });

  it("posts completion and navigates the parent when iframe handoff fallback fires", async () => {
    jest.useFakeTimers();
    const parentPostMessage = jest.fn();
    const parentReplace = jest.fn();

    Object.defineProperty(window, "parent", {
      configurable: true,
      value: {
        postMessage: parentPostMessage,
        location: {
          replace: parentReplace,
        },
      },
    });

    mockSearchParams = new URLSearchParams({
      returnUrl: "/app",
      attemptId: "iframe-attempt",
      authResult: "signup",
    });

    render(<GoogleAuthCompletePage />);

    expect(parentPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "GOOGLE_AUTH_COMPLETED",
        authResult: "signup",
        attemptId: "iframe-attempt",
        returnUrl: "/app",
      }),
      window.location.origin,
    );
    expect(localStorage.getItem("google_auth_completed")).toContain(
      "GOOGLE_AUTH_COMPLETED",
    );

    act(() => {
      jest.advanceTimersByTime(4000);
    });

    expect(parentReplace).toHaveBeenCalledWith("/app");
  });
});
