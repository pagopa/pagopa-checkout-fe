/* eslint-disable sonarjs/no-identical-functions */
import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import IframeCardForm, {
  retrievePaymentSessionFn,
  handleSessionPaymentMethodResponse,
} from "../IframeCardForm";
import { IdFields } from "../types";
import * as helper from "../../../../../utils/api/helper";
import * as sessionStorage from "../../../../../utils/storage/sessionStorage";
import * as eventListeners from "../../../../../utils/eventListeners";
import { CheckoutRoutes } from "../../../../../routes/models/routeModel";
import { ErrorsType } from "../../../../../utils/errors/checkErrorsModel";
import "@testing-library/jest-dom";

jest.mock("../../../../../utils/config/config", () => ({
  getConfigOrThrow: jest.fn(() => ({
    CHECKOUT_PM_HOST: "https://test.host",
    CHECKOUT_PM_API_BASEPATH: "/api",
    CHECKOUT_API_ECOMMERCE_BASEPATH: "/ecommerce",
    CHECKOUT_API_ECOMMERCE_BASEPATH_V2: "/ecommerce/v2",
    CHECKOUT_API_ECOMMERCE_BASEPATH_AUTH_V1: "/ecommerce/checkout/auth/v1",
    CHECKOUT_API_FEATURE_FLAGS_BASEPATH: "/feature-flags",
    CHECKOUT_API_TIMEOUT: 10000,
    CHECKOUT_ENV: "test",
    CHECKOUT_PAGOPA_APIM_HOST: "https://test.apim.host",
    CHECKOUT_PAGOPA_ASSETS_CDN: "https://test.assets.cdn",
    CHECKOUT_PAGOPA_LOGOS_CDN: "https://test.logos.cdn",
    CHECKOUT_API_PAYMENT_ACTIVATIONS_BASEPATH: "/activations",
    CHECKOUT_API_PAYMENT_TRANSACTIONS_BASEPATH: "/transactions",
    CHECKOUT_POLLING_ACTIVATION_INTERVAL: 10000,
    CHECKOUT_POLLING_ACTIVATION_ATTEMPTS: 5,
    CHECKOUT_DONATIONS_URL: "https://test.donations.url",
    CHECKOUT_SURVEY_SHOW: false,
    CHECKOUT_NPG_SDK_URL: "https://test.npg.sdk.url",
    CHECKOUT_NPG_SDK_WEB_ORIGIN: "https://test.npg.sdk.url",
    CHECKOUT_API_RETRY_NUMBERS: 10,
    CHECKOUT_API_RETRY_DELAY: 3000,
    CHECKOUT_GDI_CHECK_TIMEOUT: 5000,
    CHECKOUT_API_AUTH_SERVICE_BASEPATH_V1: "/auth/v1",
    CHECKOUT_API_RETRY_NUMBERS_LINEAR: 5,
    CHECKOUT_API_WALLET_BASEPATH_V1: "/wallet/v1",
  })),
}));

// Box mock that handles MUI props properly
jest.mock("@mui/material", () => ({
  Box: ({
    children,
    display,
    justifyContent,
    sx,
    mt,
    mb,
    width,
    ...props
  }: any) => {
    // eslint-disable-next-line functional/immutable-data
    const style: Record<string, string | number> = {};

    if (mt) {
      // eslint-disable-next-line functional/immutable-data
      style.marginTop = typeof mt === "number" ? `${mt * 8}px` : mt;
    }
    if (mb) {
      // eslint-disable-next-line functional/immutable-data
      style.marginBottom = typeof mb === "number" ? `${mb * 8}px` : mb;
    }
    if (width) {
      // eslint-disable-next-line functional/immutable-data
      style.width = width;
    }
    if (display) {
      // eslint-disable-next-line functional/immutable-data
      style.display = display;
    }

    // Don't pass MUI-specific props to the DOM
    return (
      <div
        data-testid="box-component"
        style={style}
        {...props}
        data-display={display}
        data-justifycontent={justifyContent}
      >
        {children}
      </div>
    );
  },
  // eslint-disable-next-line sonarjs/cognitive-complexity
  Typography: ({ children, variant, component, sx, ...props }: any) => {
    // eslint-disable-next-line functional/immutable-data
    const style: Record<string, string> = {};
    if (sx) {
      if (sx.mt) {
        // eslint-disable-next-line functional/immutable-data
        style.marginTop = typeof sx.mt === "number" ? `${sx.mt * 8}px` : sx.mt;
      }
      if (sx.mb) {
        // eslint-disable-next-line functional/immutable-data
        style.marginBottom =
          typeof sx.mb === "number" ? `${sx.mb * 8}px` : sx.mb;
      }
      if (sx.pb) {
        // eslint-disable-next-line functional/immutable-data
        style.paddingBottom =
          typeof sx.pb === "number" ? `${sx.pb * 8}px` : sx.pb;
      }
      if (sx.whiteSpace) {
        // eslint-disable-next-line functional/immutable-data
        style.whiteSpace = sx.whiteSpace;
      }
    }
    return (
      <div
        data-testid="typography-component"
        data-variant={variant}
        data-component={component}
        style={style}
        {...props}
      >
        {children}
      </div>
    );
  },
  Button: ({ children, onClick, variant, ...props }: any) => (
    <button onClick={onClick} data-variant={variant} {...props}>
      {children}
    </button>
  ),
}));

const mockIframeFieldCardNumber = () => {
  expect(screen.getByTestId("iframe-field-CARD_NUMBER")).toBeInTheDocument();
};

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock("../../../../../components/FormButtons/FormButtons", () => ({
  FormButtons: ({
    handleSubmit,
    handleCancel,
    disabledSubmit,
    loadingSubmit,
  }: any) => (
    <div data-testid="form-buttons">
      <button
        onClick={handleSubmit}
        disabled={disabledSubmit}
        data-loading={loadingSubmit}
        data-testid="submit-button"
      >
        Submit
      </button>
      <button onClick={handleCancel} data-testid="cancel-button">
        Cancel
      </button>
    </div>
  ),
}));

jest.mock("../../../../../components/modals/ErrorModal", () => ({
  __esModule: true,
  default: ({ error, open, onClose }: any) =>
    open ? (
      <div data-testid="error-modal">
        <div data-testid="error-message">{error}</div>
        <button onClick={onClose} data-testid="close-error-modal">
          Close
        </button>
      </div>
    ) : null,
}));

jest.mock("../../../../../components/modals/InformationModal", () => ({
  __esModule: true,
  default: ({ open, onClose, children }: any) =>
    open ? (
      <div data-testid="information-modal">
        {children}
        <button onClick={onClose} data-testid="close-info-modal">
          Close
        </button>
      </div>
    ) : null,
}));

jest.mock("../IframeCardField", () => ({
  IframeCardField: ({
    label,
    id,
    isValid,
    isTouched,
    errorMessage,
    activeField,
    isAllFieldsLoaded,
  }: any) => (
    <div
      data-testid={`iframe-field-${id}`}
      data-active={activeField === id}
      data-loaded={isAllFieldsLoaded}
      data-touched={isTouched === true}
    >
      <label>{label}</label>
      <div data-valid={isValid}>{errorMessage}</div>
    </div>
  ),
}));

jest.mock("../../../../../utils/api/helper", () => ({
  activatePayment: jest.fn(),
  getFees: jest.fn(),
  npgSessionsFields: jest.fn(),
  retrieveCardData: jest.fn(),
}));

jest.mock("../../../../../utils/api/transactionsErrorHelper", () => ({
  onErrorActivate: jest.fn(),
}));

jest.mock("../../../../../utils/storage/sessionStorage", () => ({
  SessionItems: {
    orderId: "orderId",
    correlationId: "correlationId",
    loginOriginPage: "loginOriginPage",
    enablePspPage: "enablePspPage",
  },
  setSessionItem: jest.fn(),
}));

jest.mock("../../../../../utils/buildConfig", () => ({
  __esModule: true,
  default: jest.fn((callbacks: any) => callbacks),
}));

jest.mock("../../../../../utils/eventListeners", () => ({
  clearNavigationEvents: jest.fn(),
}));

// Mock redux
const mockDispatch = jest.fn();
jest.mock("../../../../../redux/hooks/hooks", () => ({
  useAppDispatch: () => mockDispatch,
}));

jest.mock("../../../../../redux/slices/threshold", () => ({
  setThreshold: jest.fn(() => ({ type: "SET_THRESHOLD" })),
}));

/* eslint-disable functional/immutable-data */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
global.Build = jest.fn().mockImplementation((config) => {
  // Store the callbacks for later use in tests
  if (config.onAllFieldsLoaded) {
    setTimeout(() => config.onAllFieldsLoaded(), 0);
  }

  return {
    confirmData: jest.fn((callback) => {
      if (callback) {
        callback();
      }
      if (config.onReadyForPayment) {
        setTimeout(() => config.onReadyForPayment(), 0);
      }
    }),
  };
});

/* eslint-disable functional/immutable-data */
// Mock localStorage
const localStorageMock = (() => {
  // eslint-disable-next-line functional/no-let
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
  };
})();
Object.defineProperty(window, "localStorage", { value: localStorageMock });
/* eslint-enable functional/immutable-data */

// Mock window.location
const originalLocation = window.location;
// eslint-disable-next-line functional/no-let
let locationMock: Record<string, any>;

beforeAll(() => {
  // Create a location mock that allows replace to be mocked
  locationMock = {
    ...originalLocation,
    replace: jest.fn(),
  };

  // Use defineProperty with configurable: true to allow it to be restored later
  // eslint-disable-next-line functional/immutable-data
  Object.defineProperty(window, "location", {
    configurable: true,
    value: locationMock,
    writable: true,
  });
});

afterAll(() => {
  // Restore the original location
  // eslint-disable-next-line functional/immutable-data
  Object.defineProperty(window, "location", {
    configurable: true,
    value: originalLocation,
    writable: true,
  });
});

// Helper function to reduce cognitive complexity
const setupMockSessionResponse = () => ({
  orderId: "order123",
  correlationId: "corr123",
  paymentMethodData: {
    form: [
      { id: "CARD_NUMBER", label: "Card Number" },
      { id: "EXPIRATION_DATE", label: "Expiration Date" },
      { id: "SECURITY_CODE", label: "CVV" },
      { id: "CARDHOLDER_NAME", label: "Cardholder Name" },
    ],
  },
});

// Helper function to reduce cognitive complexity
const setupSimpleMockSessionResponse = () => ({
  orderId: "order123",
  correlationId: "corr123",
  paymentMethodData: {
    form: [{ id: "CARD_NUMBER", label: "Card Number" }],
  },
});

describe("IframeCardForm", () => {
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.clear();

    // Reset the location mock's replace function before each test
    // eslint-disable-next-line functional/immutable-data
    locationMock.replace = jest.fn();
  });

  it("should render the form with fields", async () => {
    // Mock the API response
    const mockSessionResponse = setupMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Check if all fields are rendered
    await waitFor(() => {
      expect(
        screen.getByTestId("iframe-field-CARD_NUMBER")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("iframe-field-EXPIRATION_DATE")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("iframe-field-SECURITY_CODE")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("iframe-field-CARDHOLDER_NAME")
      ).toBeInTheDocument();
    });

    // Check if form buttons are rendered
    expect(screen.getByTestId("form-buttons")).toBeInTheDocument();
    expect(screen.getByTestId("submit-button")).toBeInTheDocument();
    expect(screen.getByTestId("cancel-button")).toBeInTheDocument();
  });

  it("should handle form submission when all fields are valid", async () => {
    // Mock the API response
    const mockSessionResponse = setupMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    // Mock activatePayment
    (helper.activatePayment as jest.Mock).mockImplementation(
      ({ onResponseActivate }) => {
        onResponseActivate("payment123", "order123");
      }
    );

    // Mock retrieveCardData
    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({ bin: "123456" });
      }
    );

    // Mock getFees
    (helper.getFees as jest.Mock).mockImplementation((onSuccess) => {
      onSuccess(true);
    });

    const { rerender } = render(<IframeCardForm onCancel={mockOnCancel} />);

    // Wait for the component to render and initialize
    await waitFor(() => {
      expect(
        screen.getByTestId("iframe-field-CARD_NUMBER")
      ).toBeInTheDocument();
    });

    // Get the onChange handler from the Build constructor
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const buildConfig = (global.Build as jest.Mock).mock.calls[0][0];
    const onChangeHandler = buildConfig.onChange;

    // Simulate each field becoming valid
    if (onChangeHandler) {
      Object.values(IdFields).forEach((fieldId) => {
        act(() => {
          onChangeHandler(fieldId, {
            isValid: true,
            errorCode: null,
            errorMessage: null,
          });
        });
      });
    }

    // Rerender to update the form state
    rerender(<IframeCardForm onCancel={mockOnCancel} />);

    // Submit the form
    const submitButton = screen.getByTestId("submit-button");
    fireEvent.click(submitButton);

    // Check if confirmData was called
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    expect(global.Build).toHaveBeenCalled();
  });

  it("should handle API errors", async () => {
    // Mock the API error
    (helper.npgSessionsFields as jest.Mock).mockImplementation((onError) => {
      onError(ErrorsType.GENERIC_ERROR);
    });

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Check if error modal is shown
    await waitFor(() => {
      expect(screen.getByTestId("error-modal")).toBeInTheDocument();
      expect(screen.getByTestId("error-message")).toHaveTextContent(
        ErrorsType.GENERIC_ERROR
      );
    });
  });

  it("should handle unauthorized errors", async () => {
    // Mock the API unauthorized error
    (helper.npgSessionsFields as jest.Mock).mockImplementation((onError) => {
      onError(ErrorsType.UNAUTHORIZED);
    });

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Check if redirected to auth expired page
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        `/${CheckoutRoutes.AUTH_EXPIRED}`
      );
      expect(sessionStorage.setSessionItem).toHaveBeenCalledWith(
        sessionStorage.SessionItems.loginOriginPage,
        expect.any(String)
      );
    });
  });

  it("should handle PSP not found scenario", async () => {
    // Mock the API response
    const mockSessionResponse = setupSimpleMockSessionResponse();

    // eslint-disable-next-line functional/no-let
    let capturedBuildConfig: any = {};

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    (global.Build as jest.Mock).mockImplementationOnce((config) => {
      capturedBuildConfig = config;
      if (config.onAllFieldsLoaded) {
        setTimeout(() => config.onAllFieldsLoaded(), 0);
      }
      return {
        confirmData: jest.fn((callback) => {
          if (callback) {
            callback();
          }
        }),
      };
    });

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    // Mock activatePayment to call onResponseActivate which triggers retrievePaymentSession
    (helper.activatePayment as jest.Mock).mockImplementation(
      ({ onResponseActivate }) => {
        onResponseActivate("payment123", "order123");
      }
    );

    // Mock retrieveCardData to return a valid response with bin
    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          bin: "123456",
          lastFourDigits: "9876",
          expiringDate: "1230",
          brand: "VISA",
        });
      }
    );

    // Mock getFees to trigger onPspNotFound
    (helper.getFees as jest.Mock).mockImplementation(
      (_onSuccess, onPspNotFound) => {
        onPspNotFound();
      }
    );

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Wait for the component to render
    await waitFor(mockIframeFieldCardNumber);

    // Trigger onReadyForPayment from the Build config
    await act(async () => {
      capturedBuildConfig.onReadyForPayment();
    });

    // Now the information modal should be visible (PSP not found)
    await waitFor(() => {
      expect(screen.getByTestId("information-modal")).toBeInTheDocument();
    });

    // Close the modal via the button inside InformationModal children
    const pspNotFoundCta = screen.getByText("pspUnavailable.cta.primary");
    fireEvent.click(pspNotFoundCta);

    // Check navigation to SCEGLI_METODO
    expect(mockNavigate).toHaveBeenCalledWith(
      `/${CheckoutRoutes.SCEGLI_METODO}`,
      { replace: true }
    );
  });

  it("should announce to screen readers that all fields are required", () => {
    render(<IframeCardForm onCancel={mockOnCancel} />);

    expect(
      screen.getByText("inputCardPage.allFieldsRequired")
    ).toBeInTheDocument();
  });

  it("should handle cancel button click", () => {
    render(<IframeCardForm onCancel={mockOnCancel} />);

    const cancelButton = screen.getByTestId("cancel-button");
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it("should handle Build initialization error", async () => {
    // Mock the API response
    const mockSessionResponse = setupSimpleMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    // Make Build constructor throw an error
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    (global.Build as jest.Mock).mockImplementationOnce(() => {
      throw new Error("Build initialization error");
    });

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Check if redirected to error page
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(`/${CheckoutRoutes.ERRORE}`, {
        replace: true,
      });
    });
  });

  it("should handle form submission error when buildInstance is undefined", async () => {
    // Mock the API response
    const mockSessionResponse = setupMockSessionResponse();

    // Mock Build to return an instance whose confirmData throws
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    (global.Build as jest.Mock).mockImplementationOnce((config) => {
      if (config.onAllFieldsLoaded) {
        setTimeout(() => config.onAllFieldsLoaded(), 0);
      }
      return {
        confirmData: jest.fn(() => {
          throw new Error("confirmData failed");
        }),
      };
    });

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    const { rerender } = render(<IframeCardForm onCancel={mockOnCancel} />);

    // Wait for the component to render and fields to be loaded
    await waitFor(() => {
      expect(
        screen.getByTestId("iframe-field-CARD_NUMBER")
      ).toBeInTheDocument();
    });

    // Wait for onAllFieldsLoaded to fire (setTimeout 0)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    // Get the onChange handler from the Build constructor and set all fields valid
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const buildConfig = (global.Build as jest.Mock).mock.calls[0][0];
    const onChangeHandler = buildConfig.onChange;

    if (onChangeHandler) {
      Object.values(IdFields).forEach((fieldId) => {
        act(() => {
          onChangeHandler(fieldId, {
            isValid: true,
            errorCode: null,
            errorMessage: null,
          });
        });
      });
    }

    rerender(<IframeCardForm onCancel={mockOnCancel} />);

    // Submit the form — confirmData will throw, triggering the catch block
    const submitButton = screen.getByTestId("submit-button");
    await act(async () => {
      fireEvent.click(submitButton);
    });

    // The catch block calls onError(ErrorsType.GENERIC_ERROR) which opens the error modal
    await waitFor(() => {
      expect(screen.getByTestId("error-modal")).toBeInTheDocument();
      expect(screen.getByTestId("error-message")).toHaveTextContent(
        ErrorsType.GENERIC_ERROR
      );
    });
  });

  it("should handle field status changes", async () => {
    // Mock the API response
    const mockSessionResponse = setupMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    const { rerender } = render(<IframeCardForm onCancel={mockOnCancel} />);

    // Wait for the component to render and initialize
    await waitFor(mockIframeFieldCardNumber);

    // Get the onChange handler from the Build constructor
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const buildConfig = (global.Build as jest.Mock).mock.calls[0][0];
    const onChangeHandler = buildConfig.onChange;

    // Simulate field status changes
    if (onChangeHandler) {
      // Set CARD_NUMBER as invalid
      act(() => {
        onChangeHandler("CARD_NUMBER", {
          isValid: false,
          errorCode: "INVALID_CARD",
          errorMessage: "Invalid card number",
        });
      });

      // Rerender to update the form state
      rerender(<IframeCardForm onCancel={mockOnCancel} />);

      // Check if the field shows the error
      expect(screen.getByTestId("iframe-field-CARD_NUMBER")).toHaveAttribute(
        "data-active",
        "true"
      );

      // Set CARD_NUMBER as valid
      act(() => {
        onChangeHandler("CARD_NUMBER", {
          isValid: true,
          errorCode: null,
          errorMessage: null,
        });
      });

      // Set all fields as valid
      // eslint-disable-next-line sonarjs/no-identical-functions
      Object.values(IdFields).forEach((fieldId) => {
        // eslint-disable-next-line sonarjs/no-identical-functions
        act(() => {
          onChangeHandler(fieldId, {
            isValid: true,
            errorCode: null,
            errorMessage: null,
          });
        });
      });

      // Rerender to update the form state
      rerender(<IframeCardForm onCancel={mockOnCancel} />);
    }
  });

  it("should handle payment redirect", async () => {
    // Mock the API response
    const mockSessionResponse = setupSimpleMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Wait for the component to render and initialize
    await waitFor(mockIframeFieldCardNumber);

    // Get the onPaymentRedirect handler from the Build constructor
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const buildConfig = (global.Build as jest.Mock).mock.calls[0][0];
    const onPaymentRedirectHandler = buildConfig.onPaymentRedirect;

    // Trigger payment redirect
    if (onPaymentRedirectHandler) {
      act(() => {
        onPaymentRedirectHandler("https://example.com/redirect");
      });

      // Check if navigation events are cleared
      expect(eventListeners.clearNavigationEvents).toHaveBeenCalled();

      // Check if location.replace was called with the redirect URL
      expect(locationMock.replace).toHaveBeenCalledWith(
        "https://example.com/redirect"
      );
    }
  });

  it("should handle payment completion", async () => {
    // Mock the API response
    const mockSessionResponse = setupSimpleMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Wait for the component to render and initialize
    await waitFor(mockIframeFieldCardNumber);

    // Get the onPaymentComplete handler from the Build constructor
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const buildConfig = (global.Build as jest.Mock).mock.calls[0][0];
    const onPaymentCompleteHandler = buildConfig.onPaymentComplete;

    // Trigger payment completion
    if (onPaymentCompleteHandler) {
      act(() => {
        onPaymentCompleteHandler();
      });

      // Check if navigation events are cleared
      expect(eventListeners.clearNavigationEvents).toHaveBeenCalled();

      // Check if navigated to the result page
      expect(mockNavigate).toHaveBeenCalledWith(`/${CheckoutRoutes.ESITO}`, {
        replace: true,
      });
    }
  });

  it("should handle error modal close", async () => {
    // Mock the API error
    (helper.npgSessionsFields as jest.Mock).mockImplementation((onError) => {
      onError(ErrorsType.GENERIC_ERROR);
    });

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // Check if error modal is shown
    await waitFor(() => {
      expect(screen.getByTestId("error-modal")).toBeInTheDocument();
    });

    // Close the error modal
    const closeButton = screen.getByTestId("close-error-modal");
    fireEvent.click(closeButton);

    // Check if redirected to error page
    expect(mockNavigate).toHaveBeenCalledWith(`/${CheckoutRoutes.ERRORE}`, {
      replace: true,
    });
  });

  it("should handle non-UNAUTHORIZED npgSessionsError (generic error branch)", async () => {
    // When onNpgSessionsError receives a non-UNAUTHORIZED error,
    // B.fold should call onError(m) which opens the error modal
    (helper.npgSessionsFields as jest.Mock).mockImplementation((onError) => {
      // Pass a generic error string (not UNAUTHORIZED)
      onError("SOME_OTHER_ERROR");
    });

    render(<IframeCardForm onCancel={mockOnCancel} />);

    // The error modal should be shown with the generic error
    await waitFor(() => {
      expect(screen.getByTestId("error-modal")).toBeInTheDocument();
      expect(screen.getByTestId("error-message")).toHaveTextContent(
        "SOME_OTHER_ERROR"
      );
    });
  });

  it("should handle window message events for field focus and blur", async () => {
    const mockSessionResponse = setupMockSessionResponse();

    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(mockSessionResponse);
      }
    );

    render(<IframeCardForm onCancel={mockOnCancel} />);

    await waitFor(mockIframeFieldCardNumber);

    // Simulate FIELD_FOCUSSED message from NPG iframe
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://test.npg.sdk.url",
          data: { event: "FIELD_FOCUSSED", id: "CARD_NUMBER" },
        })
      );
    });

    // Simulate FIELD_BLURRED message from NPG iframe
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://test.npg.sdk.url",
          data: { event: "FIELD_BLURRED", id: "CARD_NUMBER" },
        })
      );
    });

    // Simulate message from wrong origin (should be ignored)
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://wrong.origin.com",
          data: { event: "FIELD_FOCUSSED", id: "CARD_NUMBER" },
        })
      );
    });

    // Simulate message with non-object data (should be ignored)
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://test.npg.sdk.url",
          data: "not-an-object",
        })
      );
    });
  });
});

describe("IframeCardForm touched fields", () => {
  const dispatchNpgMessage = (data: Record<string, string>) =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://test.npg.sdk.url",
          data,
        })
      );
    });

  beforeEach(() => {
    jest.clearAllMocks();
    (helper.npgSessionsFields as jest.Mock).mockImplementation(
      (_onError, onResponse) => {
        onResponse(setupMockSessionResponse());
      }
    );
  });

  it("marks a field as touched only after it has been blurred", async () => {
    render(<IframeCardForm onCancel={jest.fn()} />);
    await waitFor(mockIframeFieldCardNumber);

    const cardNumber = screen.getByTestId("iframe-field-CARD_NUMBER");
    expect(cardNumber).toHaveAttribute("data-touched", "false");

    dispatchNpgMessage({ event: "FIELD_FOCUSSED", id: "CARD_NUMBER" });
    expect(cardNumber).toHaveAttribute("data-touched", "false");

    dispatchNpgMessage({ event: "FIELD_BLURRED", id: "CARD_NUMBER" });
    expect(cardNumber).toHaveAttribute("data-touched", "true");
    expect(screen.getByTestId("iframe-field-SECURITY_CODE")).toHaveAttribute(
      "data-touched",
      "false"
    );
  });

  it("falls back to the focused field when the blur event has no id", async () => {
    render(<IframeCardForm onCancel={jest.fn()} />);
    await waitFor(mockIframeFieldCardNumber);

    dispatchNpgMessage({ event: "FIELD_FOCUSSED", id: "SECURITY_CODE" });
    dispatchNpgMessage({ event: "FIELD_BLURRED" });

    expect(screen.getByTestId("iframe-field-SECURITY_CODE")).toHaveAttribute(
      "data-touched",
      "true"
    );
    expect(screen.getByTestId("iframe-field-CARD_NUMBER")).toHaveAttribute(
      "data-touched",
      "false"
    );
  });
});

describe("retrievePaymentSessionFn", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.clear();
  });

  it("should await retrieveCardData, skip getFees, and navigate to LISTA_PSP when enablePspPage is true", async () => {
    localStorageMock.setItem("enablePspPage", "true");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          bin: "123456",
          lastFourDigits: "9876",
          expiringDate: "1230",
          brand: "VISA",
        });
      }
    );

    const mockSetLoading = jest.fn();

    await retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: jest.fn(),
      onSuccess: jest.fn(),
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: mockSetLoading,
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(helper.getFees).not.toHaveBeenCalled();
    expect(mockSetLoading).toHaveBeenCalledWith(false);
    expect(mockNavigate).toHaveBeenCalledWith(`/${CheckoutRoutes.LISTA_PSP}`);
  });

  it("should NOT navigate to LISTA_PSP when enablePspPage is true and retrieveCardData reports a connection/server error", async () => {
    localStorageMock.setItem("enablePspPage", "true");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onError, onResponseSessionPaymentMethod }) => {
        onError(ErrorsType.CONNECTION);
        onResponseSessionPaymentMethod({});
      }
    );

    const mockOnError = jest.fn();
    const mockSetLoading = jest.fn();

    await retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: mockOnError,
      onSuccess: jest.fn(),
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: mockSetLoading,
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.CONNECTION);
    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.GENERIC_ERROR);
    expect(mockNavigate).not.toHaveBeenCalledWith(
      `/${CheckoutRoutes.LISTA_PSP}`
    );
  });

  it("should NOT navigate to LISTA_PSP when enablePspPage is true and the response has no bin", async () => {
    localStorageMock.setItem("enablePspPage", "true");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          lastFourDigits: "9876",
          expiringDate: "1230",
          brand: "VISA",
        });
      }
    );

    const mockOnError = jest.fn();
    const mockSetLoading = jest.fn();

    await retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: mockOnError,
      onSuccess: jest.fn(),
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: mockSetLoading,
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.GENERIC_ERROR);
    expect(mockSetLoading).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalledWith(
      `/${CheckoutRoutes.LISTA_PSP}`
    );
  });

  it("should call retrieveCardData and getFees when enablePspPage is false", () => {
    localStorageMock.setItem("enablePspPage", "false");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          bin: "123456",
          lastFourDigits: "9876",
          expiringDate: "1230",
          brand: "VISA",
        });
      }
    );

    (helper.getFees as jest.Mock).mockImplementation((onSuccess) => {
      onSuccess(false);
    });

    const mockOnSuccess = jest.fn();

    void retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: jest.fn(),
      onSuccess: mockOnSuccess,
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: jest.fn(),
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(helper.getFees).toHaveBeenCalled();
    expect(mockOnSuccess).toHaveBeenCalledWith(false);
  });

  it("should call retrieveCardData when enablePspPage is not set in localStorage", () => {
    // localStorage does not have enablePspPage set (returns null)
    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          bin: "123456",
          lastFourDigits: "9876",
          expiringDate: "1230",
          brand: "VISA",
        });
      }
    );

    (helper.getFees as jest.Mock).mockImplementation((onSuccess) => {
      onSuccess(true);
    });

    const mockOnSuccess = jest.fn();
    const mockSetLoading = jest.fn();

    void retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: jest.fn(),
      onSuccess: mockOnSuccess,
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: mockSetLoading,
    });

    expect(mockSetLoading).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(helper.getFees).toHaveBeenCalled();
    expect(mockOnSuccess).toHaveBeenCalledWith(true);
  });

  it("should call onError with GENERIC_ERROR when decode fails (invalid response)", () => {
    localStorageMock.setItem("enablePspPage", "false");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        // Pass an invalid response that will fail io-ts decode
        onResponseSessionPaymentMethod({ invalid: "data" });
      }
    );

    const mockOnError = jest.fn();

    void retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: mockOnError,
      onSuccess: jest.fn(),
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: jest.fn(),
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.GENERIC_ERROR);
    expect(helper.getFees).not.toHaveBeenCalled();
  });

  it("should call onError with GENERIC_ERROR when decode succeeds but bin is undefined", () => {
    localStorageMock.setItem("enablePspPage", "false");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        // Pass a response where bin is missing/undefined
        // Since bin is required in the io-ts type, decode will fail
        // and O.fromEither will return None
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          lastFourDigits: "9876",
          expiringDate: "1230",
          brand: "VISA",
        });
      }
    );

    const mockOnError = jest.fn();

    void retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: mockOnError,
      onSuccess: jest.fn(),
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: jest.fn(),
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.GENERIC_ERROR);
    expect(helper.getFees).not.toHaveBeenCalled();
  });

  it("should call getFees with onPspNotFound when decode succeeds and bin is present", () => {
    localStorageMock.setItem("enablePspPage", "false");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          bin: "654321",
          lastFourDigits: "1111",
          expiringDate: "1225",
          brand: "MASTERCARD",
        });
      }
    );

    const mockOnPspNotFound = jest.fn();
    (helper.getFees as jest.Mock).mockImplementation(
      (_onSuccess, onPspNotFound) => {
        onPspNotFound();
      }
    );

    void retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: jest.fn(),
      onSuccess: jest.fn(),
      onPspNotFound: mockOnPspNotFound,
      navigate: mockNavigate,
      setLoading: jest.fn(),
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(helper.getFees).toHaveBeenCalled();
    expect(mockOnPspNotFound).toHaveBeenCalled();
  });

  it("should call getFees with onError when getFees triggers error callback", () => {
    localStorageMock.setItem("enablePspPage", "false");

    (helper.retrieveCardData as jest.Mock).mockImplementation(
      ({ onResponseSessionPaymentMethod }) => {
        onResponseSessionPaymentMethod({
          sessionId: "session123",
          bin: "654321",
          lastFourDigits: "1111",
          expiringDate: "1225",
          brand: "MASTERCARD",
        });
      }
    );

    const mockOnError = jest.fn();
    (helper.getFees as jest.Mock).mockImplementation(
      (_onSuccess, _onPspNotFound, onError) => {
        onError("FEE_ERROR");
      }
    );

    void retrievePaymentSessionFn({
      paymentMethodId: "pm123",
      orderId: "order123",
      onError: mockOnError,
      onSuccess: jest.fn(),
      onPspNotFound: jest.fn(),
      navigate: mockNavigate,
      setLoading: jest.fn(),
    });

    expect(helper.retrieveCardData).toHaveBeenCalled();
    expect(helper.getFees).toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith("FEE_ERROR");
  });
});

describe("handleSessionPaymentMethodResponse", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call onError with GENERIC_ERROR when response fails decode", () => {
    const mockOnError = jest.fn();
    const mockOnSuccess = jest.fn();
    const mockOnPspNotFound = jest.fn();

    handleSessionPaymentMethodResponse(
      { invalid: "data" },
      mockOnError,
      mockOnSuccess,
      mockOnPspNotFound
    );

    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.GENERIC_ERROR);
    expect(helper.getFees).not.toHaveBeenCalled();
  });

  it("should call onError with GENERIC_ERROR when response has no bin field", () => {
    const mockOnError = jest.fn();
    const mockOnSuccess = jest.fn();
    const mockOnPspNotFound = jest.fn();

    // Missing bin field causes decode to fail
    handleSessionPaymentMethodResponse(
      {
        sessionId: "session123",
        lastFourDigits: "9876",
        expiringDate: "1230",
        brand: "VISA",
      },
      mockOnError,
      mockOnSuccess,
      mockOnPspNotFound
    );

    expect(mockOnError).toHaveBeenCalledWith(ErrorsType.GENERIC_ERROR);
    expect(helper.getFees).not.toHaveBeenCalled();
  });

  it("should call getFees when decode succeeds and bin is present", () => {
    const mockOnError = jest.fn();
    const mockOnSuccess = jest.fn();
    const mockOnPspNotFound = jest.fn();

    (helper.getFees as jest.Mock).mockImplementation((onSuccess) => {
      onSuccess(true);
    });

    handleSessionPaymentMethodResponse(
      {
        sessionId: "session123",
        bin: "123456",
        lastFourDigits: "9876",
        expiringDate: "1230",
        brand: "VISA",
      },
      mockOnError,
      mockOnSuccess,
      mockOnPspNotFound
    );

    expect(mockOnError).not.toHaveBeenCalled();
    expect(helper.getFees).toHaveBeenCalledWith(
      mockOnSuccess,
      mockOnPspNotFound,
      mockOnError,
      "123456"
    );
    expect(mockOnSuccess).toHaveBeenCalledWith(true);
  });

  it("should call getFees with onPspNotFound when psp is not found", () => {
    const mockOnError = jest.fn();
    const mockOnSuccess = jest.fn();
    const mockOnPspNotFound = jest.fn();

    (helper.getFees as jest.Mock).mockImplementation(
      (_onSuccess, onPspNotFound) => {
        onPspNotFound();
      }
    );

    handleSessionPaymentMethodResponse(
      {
        sessionId: "session123",
        bin: "654321",
        lastFourDigits: "1111",
        expiringDate: "1225",
        brand: "MASTERCARD",
      },
      mockOnError,
      mockOnSuccess,
      mockOnPspNotFound
    );

    expect(mockOnError).not.toHaveBeenCalled();
    expect(helper.getFees).toHaveBeenCalled();
    expect(mockOnPspNotFound).toHaveBeenCalled();
  });
});
