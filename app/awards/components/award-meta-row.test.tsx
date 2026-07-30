import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { AwardPrizeBlock, AwardPrizeSeparator, AwardQuantityRow } from "./award-meta-row";
import { awardsMessages } from "@/utils/i18n";

// Direct tests for the three meta primitives. `award-card-detail.test.tsx`
// exercises them through the card, which cannot distinguish "the block omits an
// absent note" from "the card never passed one" — that distinction is what these
// cover, plus the zero-padding the design depends on.

const VI = awardsMessages.vi;

afterEach(cleanup);

describe("AwardQuantityRow", () => {
  it("renders label, count and unit", () => {
    render(<AwardQuantityRow label={VI.quantityLabel} quantity={{ value: "10", unit: "Cá nhân" }} />);
    expect(screen.getByText("Số lượng giải thưởng:")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Cá nhân")).toBeInTheDocument();
  });

  it("keeps the design's zero padding verbatim", () => {
    // "02"/"03" are copy, not numbers — any numeric coercion en route would
    // silently print "2" and break parity with the design.
    render(<AwardQuantityRow label="L" quantity={{ value: "02", unit: "Tập thể" }} />);
    expect(screen.getByText("02")).toBeInTheDocument();
    expect(screen.queryByText("2")).not.toBeInTheDocument();
  });

  it("renders the long Signature unit without truncating it", () => {
    render(<AwardQuantityRow label="L" quantity={{ value: "01", unit: "Cá nhân hoặc tập thể" }} />);
    expect(screen.getByText("Cá nhân hoặc tập thể")).toBeInTheDocument();
  });

  it("uses the localized label it is handed", () => {
    render(
      <AwardQuantityRow
        label={awardsMessages.en.quantityLabel}
        quantity={{ value: "01", unit: "Individual" }}
      />,
    );
    expect(screen.getByText("Number of awards:")).toBeInTheDocument();
    expect(screen.queryByText("Số lượng giải thưởng:")).not.toBeInTheDocument();
  });
});

describe("AwardPrizeBlock", () => {
  it("renders label, money figure and note", () => {
    render(
      <AwardPrizeBlock
        label={VI.prizeLabel}
        prize={{ value: "7.000.000 VNĐ", note: "cho mỗi giải thưởng" }}
      />,
    );
    expect(screen.getByText("Giá trị giải thưởng:")).toBeInTheDocument();
    expect(screen.getByText("7.000.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText("cho mỗi giải thưởng")).toBeInTheDocument();
  });

  it("renders no note paragraph at all when the prize has none", () => {
    // Best Manager and MVP carry no qualifier in the design. An empty <p> here
    // would still add 16px of gap, so absence is asserted structurally.
    const { container } = render(
      <AwardPrizeBlock label={VI.prizeLabel} prize={{ value: "10.000.000 VNĐ" }} />,
    );
    expect(container.querySelectorAll("p")).toHaveLength(1);
    expect(container.querySelector("p")).toHaveTextContent("10.000.000 VNĐ");
  });

  it("treats an empty-string note as content-free rather than rendering a blank line", () => {
    const { container } = render(
      <AwardPrizeBlock label={VI.prizeLabel} prize={{ value: "1 VNĐ", note: "" }} />,
    );
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });

  it("uses the localized label it is handed", () => {
    render(
      <AwardPrizeBlock
        label={awardsMessages.en.prizeLabel}
        prize={{ value: "7,000,000 VND", note: "per award" }}
      />,
    );
    expect(screen.getByText("Prize value:")).toBeInTheDocument();
    expect(screen.getByText("per award")).toBeInTheDocument();
  });
});

describe("AwardPrizeSeparator", () => {
  it("renders the separator word and a rule", () => {
    const { container } = render(<AwardPrizeSeparator label={VI.orSeparator} />);
    expect(screen.getByText("Hoặc")).toBeInTheDocument();
    expect(container.querySelectorAll(".bg-divider")).toHaveLength(1);
  });

  it("renders the localized separator", () => {
    render(<AwardPrizeSeparator label={awardsMessages.en.orSeparator} />);
    expect(screen.getByText("Or")).toBeInTheDocument();
  });
});
