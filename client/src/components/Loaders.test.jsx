import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Skeleton } from "./Loaders";

test("skeleton renders a stable loading placeholder", () => {
  render(<Skeleton className="h-40" />);
  const placeholder = screen.getByTestId("skeleton");
  expect(placeholder).toHaveClass("h-40");
});
