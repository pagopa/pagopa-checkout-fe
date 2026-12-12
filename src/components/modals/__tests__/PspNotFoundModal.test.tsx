import "@testing-library/jest-dom";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PspNotFoundModal } from "../PspNotFoundModal";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("PspNotFoundModal", () => {
  it("renders title as h2 labelling the dialog, body and CTA", () => {
    render(<PspNotFoundModal open={true} onClose={jest.fn()} />);

    const title = screen.getByRole("heading", {
      level: 2,
      name: "pspUnavailable.title",
    });
    expect(title).toHaveAttribute("id", "pspNotFoundTitleId");
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "pspUnavailable.title"
    );
    expect(screen.getByText("pspUnavailable.body")).toHaveAttribute(
      "id",
      "pspNotFoundBodyId"
    );
    expect(
      screen.getByRole("button", { name: "pspUnavailable.cta.primary" })
    ).toHaveAttribute("id", "pspNotFoundCtaId");
  });

  it("calls onClose when the CTA is clicked", () => {
    const onClose = jest.fn();
    render(<PspNotFoundModal open={true} onClose={onClose} />);

    fireEvent.click(
      screen.getByRole("button", { name: "pspUnavailable.cta.primary" })
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not render when closed", () => {
    render(<PspNotFoundModal open={false} onClose={jest.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
