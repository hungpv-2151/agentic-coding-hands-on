import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { BoardStatRow } from "./board-stat-row";

describe("BoardStatRow", () => {
  it("renders the label and value passed in", () => {
    render(<BoardStatRow label="Số Kudos bạn nhận được:" value="25" />);
    expect(screen.getByText("Số Kudos bạn nhận được:")).toBeInTheDocument();
    expect(screen.getByText("25")).toBeInTheDocument();
  });

  it("renders whatever placeholder value it is given, e.g. the signed-out dash", () => {
    render(<BoardStatRow label="Số tim bạn nhận được:" value="—" />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
