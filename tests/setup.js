import "@testing-library/jest-dom";
import { vi } from "vitest";

// Keep unit tests deterministic in mock mode even when .env.local configures a live AI key
process.env.AI_PROVIDER = "mock";

// Mock next/navigation for component and screen unit tests
export const mockPush = vi.fn();
export const mockReplace = vi.fn();
export const mockBack = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  usePathname: () => "/",
}));
