import { render, screen } from "@testing-library/react-native";

import { AnimatedSplash, splashVisible } from "@/components/AnimatedSplash";

describe("splashVisible", () => {
  it("stays up until the app is ready and the name has been seen for a moment", () => {
    expect(splashVisible(false, false)).toBe(true);
    expect(splashVisible(true, false)).toBe(true); // ready too fast: keep showing the name
    expect(splashVisible(false, true)).toBe(true); // time is up but still loading
    expect(splashVisible(true, true)).toBe(false);
  });
});

describe("AnimatedSplash", () => {
  it("shows the name and tells the app it is on screen", async () => {
    const onShown = jest.fn();
    await render(<AnimatedSplash leaving={false} onShown={onShown} />);
    expect(await screen.findByText("Handhop")).toBeTruthy();
    expect(onShown).toHaveBeenCalled();
  });
});
