// Render tests on synthetic fixtures (data from __tests__/fixtures, labelled synthetic).
// TC: the evidence report never shows a single score; buttons come only from available_actions.
import { fireEvent, render, screen } from "@testing-library/react-native";

import type { RequestDetail } from "@/api/hooks";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { ToastHost } from "@/ui/data";
import { EvidencePanel, FactorList } from "@/ui/evidence";

import fixtures from "./fixtures/lender-requests.json";

jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: "txn-ES-01" }),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

const cases = fixtures.cases as unknown as Record<string, RequestDetail>;
const wrap = async (ui: React.ReactElement) =>
  render(
    <ThemeProvider>
      <ToastHost>{ui}</ToastHost>
    </ThemeProvider>,
  );

/* ---- the loan screen reads useLoan; we feed it a fixture and record which commands run ---- */
let mockCurrent: RequestDetail = cases["ES-01"];
const mockAccept = jest.fn(async () => ({
  transaction_id: "txn-ES-01",
  state: "ACCEPTED",
}));
jest.mock("@/api/loan", () => ({
  useLoan: () => ({
    q: { isLoading: false, isRefetching: false, error: null },
    r: mockCurrent,
    eventsQ: { isLoading: false },
    events: [],
    counterPending: false,
    counterPeriod: null,
    extensionPending: false,
    extensionDue: null,
    replyBy: null,
    hadDispute: false,
    report: () => undefined,
    isLender: mockCurrent.your_role === "LENDER",
    other:
      mockCurrent.your_role === "LENDER"
        ? mockCurrent.borrower_name
        : mockCurrent.lender_name,
    can: (a: string) => mockCurrent.available_actions.includes(a),
    refetch: jest.fn(),
  }),
}));
jest.mock("@/api/hooks", () => ({
  ...jest.requireActual("@/api/hooks"),
  useLoanCommand: () => ({
    accept: mockAccept,
    decline: jest.fn(),
    cancel: jest.fn(),
  }),
}));

// eslint-disable-next-line import/first
import Loan from "@/app/(app)/request/[id]/index";

describe("evidence report (W1, W2)", () => {
  it('ES-01: no history reads as "not enough history", flat, and not negative', async () => {
    await wrap(<EvidencePanel a={cases["ES-01"].assessment!} name="Asad" />);
    expect(screen.getByText("Not enough history yet")).toBeTruthy();
    expect(
      screen.getByText(/Flat: every outcome is equally possible/),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText("View details"));
    expect(screen.getByText("No verified loans yet")).toBeTruthy();
    expect(screen.getByText(/isn't a negative finding/)).toBeTruthy();
    expect(screen.getByText("Record the deposit before handover")).toBeTruthy();
  });

  it("never prints the posterior mean as a single score", async () => {
    for (const r of Object.values(cases)) {
      if (!r.assessment) continue;
      const { unmount } = await wrap(
        <EvidencePanel a={r.assessment} name="X" />,
      );
      const pct =
        r.assessment.posterior_mean != null
          ? `${Math.round(r.assessment.posterior_mean * 100)}%`
          : null;
      if (pct) expect(screen.queryByText(pct)).toBeNull();
      await unmount();
    }
  });

  it("technical details are hidden from residents", async () => {
    await wrap(<EvidencePanel a={cases["ES-01"].assessment!} name="Asad" />);
    expect(screen.queryByText(/Technical details for reviewers/)).toBeNull();
    expect(screen.queryByText("Rule fired")).toBeNull();
  });

  it("moderators see the technical details and can fold them away", async () => {
    await wrap(
      <EvidencePanel a={cases["ES-01"].assessment!} name="Asad" moderator />,
    );
    expect(screen.getByText("Rule fired")).toBeTruthy();
    expect(screen.getByText("R3")).toBeTruthy();
    await fireEvent.press(screen.getByText(/Technical details for reviewers/));
    expect(screen.queryByText("Rule fired")).toBeNull();
  });

  it("factors below the loan minimum show a note, not a range (FR-T-08)", async () => {
    await wrap(
      <FactorList
        factors={[
          {
            metric: "on_time",
            label: "Returns on time",
            verified_loans: 1,
            enough: false,
            confidence: "low",
            note: "Shown after 3 verified loans.",
          },
          {
            metric: "care",
            label: "Care for items",
            verified_loans: 6,
            enough: true,
            interval_low: 0.6,
            interval_high: 0.9,
            estimate: 0.78,
            confidence: "moderate",
            note: "",
          },
        ]}
      />,
    );
    expect(screen.getByText("Shown after 3 verified loans.")).toBeTruthy();
    expect(screen.getByLabelText("Range from 60 to 90 percent")).toBeTruthy();
    expect(screen.queryByText("0.78")).toBeNull();
  });
});

describe("loan screen buttons follow available_actions (HCI constraint 3)", () => {
  it("lender on an ASSESSED request sees Accept and Decline, and accepting runs the command", async () => {
    mockCurrent = cases["ES-01"];
    await wrap(<Loan />);
    expect(
      screen.getByText("Asad wants to borrow your Power Drill"),
    ).toBeTruthy();
    await fireEvent.press(screen.getAllByText("Accept")[0]);
    await fireEvent.press(await screen.findByText("Accept request"));
    expect(mockAccept).toHaveBeenCalled();
  });

  it("with no available actions, no command buttons render at all", async () => {
    mockCurrent = {
      ...cases["ES-01"],
      available_actions: [],
      state: "COMPLETED",
    };
    await wrap(<Loan />);
    expect(screen.queryByText("Accept")).toBeNull();
    expect(screen.queryByText("Decline")).toBeNull();
    expect(screen.queryByText("Cancel the request")).toBeNull();
    expect(screen.getByText("Loan complete")).toBeTruthy();
  });

  it("a borrower never sees the lender-side evidence report", async () => {
    mockCurrent = {
      ...cases["ES-01"],
      your_role: "BORROWER",
      available_actions: ["cancel"],
    };
    await wrap(<Loan />);
    expect(screen.queryByText("Evidence report")).toBeNull();
    expect(screen.getByText("Cancel the request")).toBeTruthy();
    expect(screen.getByText(/never a single score about you/)).toBeTruthy();
  });
});
