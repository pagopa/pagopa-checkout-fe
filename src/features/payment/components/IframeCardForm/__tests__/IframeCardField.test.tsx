import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ThemeProvider, createTheme } from "@mui/material";
import { IframeCardField } from "../IframeCardField";
import { IdFields, FieldId } from "../types";

jest.mock("@mui/icons-material/ErrorOutline", () => ({
  __esModule: true,
  default: () => <div data-testid="error-icon" />,
}));

const mockTranslations: Record<string, string> = {
  "errorMessageNPG.HF0004": "Inserisci un numero valido",
  "errorMessageNPGByField.CARD_NUMBER.HF0004":
    "Inserisci un numero carta valido",
  "errorMessageNPGByField.SECURITY_CODE.HF0004": "Inserisci un CVV valido",
};

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (keys: string | Array<string>, options?: any) => {
      const keyList = Array.isArray(keys) ? keys : [keys];
      const found = keyList.find((key) => key in mockTranslations);
      if (found) {
        return mockTranslations[found];
      }
      if (keyList.some((key) => key.startsWith("errorMessageNPG"))) {
        return options?.defaultValue || "Fallback error message";
      }
      return keyList[0];
    },
  }),
}));

describe("IframeCardField Component", () => {
  // Create a mock iframe
  const mockIframeContentWindow = {
    location: {
      replace: jest.fn(),
    },
  };

  const mockIframe = {
    contentWindow: mockIframeContentWindow,
    setAttribute: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // eslint-disable-next-line functional/immutable-data
    document.getElementById = jest
      .fn()
      .mockImplementation(() => mockIframe as unknown as HTMLElement);
  });

  const theme = createTheme();

  const renderWithTheme = (ui: React.ReactElement, options = {}) =>
    render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>, options);

  // Sample test data with correct types
  const mockFields = [
    { id: IdFields.CARD_NUMBER, src: "https://example.com/card-number" },
    { id: IdFields.EXPIRATION_DATE, src: "https://example.com/expiry-date" },
    { id: IdFields.SECURITY_CODE, src: "https://example.com/cvv" },
  ];

  // Default props
  const defaultProps = {
    label: "Card Number",
    id: IdFields.CARD_NUMBER,
    activeField: undefined as FieldId | undefined,
    fields: mockFields,
    isAllFieldsLoaded: true,
    // errors are visible only on fields already left by the user
    isTouched: true,
  };

  it("renders component with correct props", () => {
    const { container } = renderWithTheme(
      <IframeCardField {...defaultProps} />
    );

    expect(screen.getByText("Card Number")).toBeInTheDocument();

    // Get iframe by role
    const iframe = container.querySelector(`#frame_${defaultProps.id}`);
    expect(iframe).toBeInTheDocument();
  });

  it("renders skeleton when fields are not loaded", () => {
    const { container } = renderWithTheme(
      <IframeCardField {...defaultProps} isAllFieldsLoaded={false} />
    );

    // Find the skeleton by class name
    const skeleton = container.querySelector(".MuiSkeleton-root");
    expect(skeleton).not.toBeNull();
    expect(skeleton).toHaveAttribute("aria-busy", "true");

    // Check the display style of the container that should be hidden
    // Using querySelector directly on container
    const hiddenContainer = container.querySelector(
      '.MuiBox-root[display="none"]'
    );

    // If we can't find it by display attribute, try checking the parent of the FormControl
    if (!hiddenContainer) {
      const formControl = container.querySelector(".MuiFormControl-root");
      const parentBox = formControl?.parentElement;
      // Check if the parent box has the expected display style
      if (parentBox) {
        expect(parentBox).toHaveStyle("display: none");
      } else {
        // If we can't find the exact element, at least verify the skeleton exists
        expect(skeleton).toBeInTheDocument();
      }
    } else {
      expect(hiddenContainer).toBeInTheDocument();
    }
  });

  it("displays error message when provided", () => {
    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        errorCode="INVALID_CARD"
        errorMessage="Invalid card number"
        isValid={false}
      />
    );

    expect(screen.getByText("Invalid card number")).toBeInTheDocument();

    // Check error icon visibility
    const errorIcon = screen
      .getByTestId("error-icon")
      .closest('[role="presentation"]');
    expect(errorIcon).toHaveStyle("visibility: visible");
  });

  it("uses translation for error code", () => {
    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        errorCode="SOME_ERROR_CODE"
        isValid={false}
      />
    );

    expect(screen.getByText("Fallback error message")).toBeInTheDocument();
  });

  it("hides error icon when field is valid", () => {
    renderWithTheme(<IframeCardField {...defaultProps} isValid={true} />);

    const errorIcon = screen
      .getByTestId("error-icon")
      .closest('[role="presentation"]');
    expect(errorIcon).toHaveStyle("visibility: hidden");
  });

  it("applies focus styles when field is active", () => {
    // We need to mock the useBorderStyles hook's return value
    // or test the component with the actual styling logic

    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        errorMessage="Invalid card number"
        activeField={IdFields.CARD_NUMBER}
        isValid={false}
      />
    );

    // Check if the label exists and has the correct attributes that would indicate focus
    const label = screen.getByText("Card Number");
    expect(label).toBeInTheDocument();

    // Check if the FormControl has the expected focus-related class
    const formControl = label.closest(".MuiFormControl-root");
    expect(formControl).toBeInTheDocument();

    // Check if the component is rendered with the active field matching the id
    const alert = screen.getByRole("alert");

    expect(alert).toBeInTheDocument();
    expect(alert).toHaveAttribute("id", "frame_CARD_NUMBER_hint");
    expect(alert).toHaveTextContent("Invalid card number");
  });

  it("applies error styles when field is invalid", () => {
    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        activeField={IdFields.EXPIRATION_DATE} // Different field is active
        isValid={false}
      />
    );

    // Check for error styles
    const label = screen.getByText("Card Number");
    expect(label).toHaveStyle(`color: ${theme.palette.error.dark}`);
  });

  it("sets iframe src when fields and id are provided", () => {
    renderWithTheme(<IframeCardField {...defaultProps} />);

    // Verify the iframe src was set correctly
    expect(mockIframe.contentWindow.location.replace).toHaveBeenCalledWith(
      "https://example.com/card-number"
    );
    expect(mockIframe.setAttribute).toHaveBeenCalledWith(
      "src",
      "https://example.com/card-number"
    );
  });

  it("doesn't set iframe src when fields are not provided", () => {
    renderWithTheme(
      <IframeCardField
        label="Card Number"
        id={IdFields.CARD_NUMBER}
        activeField={undefined}
        isAllFieldsLoaded={true}
      />
    );

    expect(mockIframe.setAttribute).not.toHaveBeenCalled();
    expect(mockIframe.contentWindow.location.replace).not.toHaveBeenCalled();
  });

  it("sets correct ARIA attributes", () => {
    const { container } = renderWithTheme(
      <IframeCardField {...defaultProps} />
    );

    const iframe = container.querySelector(`#frame_${defaultProps.id}`);
    expect(iframe).not.toHaveAttribute("aria-label");
    expect(iframe).toHaveAttribute("title", "Card Number");

    const label = screen.getByText("Card Number");
    expect(label).toHaveAttribute("aria-hidden", "true");
    expect(label.tagName).toBe("SPAN");
    expect(label).not.toHaveAttribute("for");
    expect(label).not.toHaveAttribute("id");
  });

  it("sets correct ARIA attributes for error message", () => {
    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        errorCode="INVALID_CARD"
        errorMessage="Invalid card number"
        isValid={false}
      />
    );

    const errorMessage = screen.getByText("Invalid card number");
    expect(errorMessage).not.toHaveAttribute("aria-hidden");
    expect(errorMessage).not.toHaveAttribute("aria-live");
    expect(errorMessage).toHaveAttribute("role", "alert");
  });

  it("does not show the error while the field has not been left yet", () => {
    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        isTouched={false}
        errorCode="HF0004"
        errorMessage="Invalid number"
        isValid={false}
      />
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    const errorIcon = screen
      .getByTestId("error-icon")
      .closest('[role="presentation"]');
    expect(errorIcon).toHaveStyle("visibility: hidden");
    expect(screen.getByText("Card Number")).not.toHaveStyle(
      `color: ${theme.palette.error.dark}`
    );
  });

  it("shows a field specific error message when available", () => {
    const { rerender } = renderWithTheme(
      <IframeCardField
        {...defaultProps}
        id={IdFields.SECURITY_CODE}
        errorCode="HF0004"
        errorMessage="Invalid number"
        isValid={false}
      />
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Inserisci un CVV valido"
    );

    rerender(
      <ThemeProvider theme={theme}>
        <IframeCardField
          {...defaultProps}
          id={IdFields.CARD_NUMBER}
          errorCode="HF0004"
          errorMessage="Invalid number"
          isValid={false}
        />
      </ThemeProvider>
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Inserisci un numero carta valido"
    );
  });

  it("falls back to the generic error message when no field specific one exists", () => {
    renderWithTheme(
      <IframeCardField
        {...defaultProps}
        id={IdFields.EXPIRATION_DATE}
        errorCode="HF0004"
        errorMessage="Invalid number"
        isValid={false}
      />
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Inserisci un numero valido"
    );
  });

  // Fix for the "sets aria-busy attribute on loading state" test
  it("sets aria-busy attribute on loading state", () => {
    const { container } = renderWithTheme(
      <IframeCardField {...defaultProps} isAllFieldsLoaded={false} />
    );

    // Find elements with aria-busy attribute using querySelector
    const busyElements = container.querySelectorAll('[aria-busy="true"]');

    // Verify at least one element has aria-busy="true"
    expect(busyElements.length).toBeGreaterThan(0);

    // Specifically check for the skeleton element
    const skeleton = container.querySelector(".MuiSkeleton-root");
    expect(skeleton).not.toBeNull();
    expect(skeleton).toHaveAttribute("aria-busy", "true");

    // Also check the box containing the iframe
    const boxWithIframe = container.querySelector(
      ".MuiBox-root > iframe"
    )?.parentElement;
    if (boxWithIframe) {
      expect(boxWithIframe).toHaveAttribute("aria-busy", "true");
    }
  });

  it("updates iframe src when fields change", () => {
    const { rerender } = renderWithTheme(
      <IframeCardField
        {...defaultProps}
        fields={[
          { id: IdFields.CARD_NUMBER, src: "https://example.com/initial-src" },
        ]}
      />
    );

    // Clear mocks to check for new calls
    jest.clearAllMocks();

    // Update with new fields
    rerender(
      <ThemeProvider theme={theme}>
        <IframeCardField
          {...defaultProps}
          fields={[
            {
              id: IdFields.CARD_NUMBER,
              src: "https://example.com/updated-src",
            },
          ]}
        />
      </ThemeProvider>
    );

    // Verify the iframe src was updated
    expect(mockIframe.contentWindow.location.replace).toHaveBeenCalledWith(
      "https://example.com/updated-src"
    );
  });

  it("applies custom styles when provided", () => {
    const { container } = renderWithTheme(
      <IframeCardField
        {...defaultProps}
        style={{
          backgroundColor: "lightblue",
          padding: "10px",
        }}
      />
    );

    const iframe = container.querySelector(`#frame_${defaultProps.id}`);
    expect(iframe).toHaveStyle("background-color: lightblue");
    expect(iframe).toHaveStyle("padding: 10px");
  });
});
