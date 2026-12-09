import "@testing-library/jest-dom";
import { vi } from "vitest";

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
