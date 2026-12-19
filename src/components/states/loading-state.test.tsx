import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { LoadingState } from "./loading-state";

describe("LoadingState", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows cold-start patience hint only after 4 seconds of loading", () => {
    vi.useFakeTimers();
    render(<LoadingState message="Loading rooms" rows={2} />);

    expect(
      screen.queryByText(/Waking up the backend server/i)
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4100);
    });

    expect(
      screen.getByText(/Waking up the backend server/i)
    ).toBeInTheDocument();
  });
});
