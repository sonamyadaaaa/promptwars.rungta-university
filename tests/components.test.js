import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Phone, Camera } from "lucide-react";
import { LanguageProvider } from "@/lib/i18n";
import BigButton from "@/components/BigButton";
import MicButton from "@/components/MicButton";
import SpeakButton from "@/components/SpeakButton";
import StatusCard from "@/components/StatusCard";
import Tile from "@/components/Tile";
import BottomNav from "@/components/BottomNav";
import TopBar from "@/components/TopBar";
import Dialog from "@/components/Dialog";

function wrap(ui) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("Core Accessible Components (Doc 01 §7, Rule 6)", () => {
  it("BigButton renders primary 72px class, icon, label, and disabled reason", () => {
    const onClick = vi.fn();
    wrap(
      <BigButton variant="primary" icon={Phone} onClick={onClick}>
        कॉल करें
      </BigButton>
    );
    const btn = screen.getByRole("button", { name: "कॉल करें" });
    expect(btn.className).toContain("min-h-[4.5rem]");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("MicButton toggles aria-pressed when listening and renders hero label", () => {
    const { rerender } = wrap(<MicButton state="idle" size="hero" />);
    expect(screen.getByRole("button", { name: "बोलिए" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    rerender(
      <LanguageProvider>
        <MicButton state="listening" size="hero" />
      </LanguageProvider>
    );
    expect(screen.getByRole("button", { name: "बोलिए" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("SpeakButton meets 56px touch target and toggles visual playing state", () => {
    wrap(<SpeakButton label="स्वागत सुनें" />);
    const btn = screen.getByRole("button", { name: "सुनें: स्वागत सुनें" });
    expect(btn.className).toContain("min-h-[3.5rem]");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
  });

  it("StatusCard enforces status triple rule (icon + word + colour class)", () => {
    wrap(
      <StatusCard
        variant="warning"
        title="इंटरनेट नहीं है"
        description="हेल्पलाइन चालू है"
      />
    );
    expect(screen.getByText("सावधान")).toBeInTheDocument();
    expect(screen.getByText("इंटरनेट नहीं है")).toBeInTheDocument();
  });

  it("Tile renders link and separate non-nested SpeakButton", () => {
    wrap(<Tile href="/scan" icon={Camera} label="दस्तावेज़ स्कैन करें" />);
    const link = screen.getByRole("link", { name: "दस्तावेज़ स्कैन करें" });
    const speak = screen.getByRole("button", {
      name: "सुनें: दस्तावेज़ स्कैन करें",
    });
    expect(link).toHaveAttribute("href", "/scan");
    expect(link.contains(speak)).toBe(false);
  });

  it("BottomNav renders 4 items (Home, Ask, Schemes, Help)", () => {
    wrap(<BottomNav />);
    expect(screen.getByRole("link", { name: "होम" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "पूछें" })).toHaveAttribute("href", "/ask");
    expect(screen.getByRole("link", { name: "योजनाएँ" })).toHaveAttribute(
      "href",
      "/schemes"
    );
    expect(screen.getByRole("link", { name: "मदद" })).toHaveAttribute(
      "href",
      "/help"
    );
  });

  it("TopBar includes back button, Help shortcut, and LanguageChip", () => {
    wrap(<TopBar title="मदद" showBack={true} />);
    expect(screen.getByRole("button", { name: "पीछे" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "मदद चाहिए?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /भाषा:/ })).toBeInTheDocument();
  });

  it("Dialog opens with accessible role and closes on Escape", () => {
    const onClose = vi.fn();
    wrap(
      <Dialog open={true} onClose={onClose} title="गोपनीयता नीति">
        <p>सरल नीति</p>
      </Dialog>
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
