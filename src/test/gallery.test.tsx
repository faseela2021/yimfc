import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { ClubGallery } from "@/components/club/club-gallery";
import { photoTime, type GalleryPhoto } from "@/lib/gallery";
import { PhotoPicker } from "@/routes/gallery";

const photos: GalleryPhoto[] = [
  { id: "new", addedAt: "2026-12-25T03:10:00Z", thumbnail: "data:image/jpeg;base64,bmV3" },
  { id: "old", addedAt: "2026-12-24T21:30:00Z", thumbnail: "data:image/jpeg;base64,b2xk" },
];

function showGallery(gallery: GalleryPhoto[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["gallery"], gallery);
  for (const photo of gallery) client.setQueryData(["gallery-photo", photo.id], `full-${photo.id}`);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<ClubGallery />, { wrapper });
}

describe("Gallery", () => {
  it("tells the date and time in Riyadh", () => {
    expect(photoTime("2026-12-25T03:10:00Z")).toBe("Friday, 25 December 2026 at 6:10 am");
    // Already the next day in Riyadh.
    expect(photoTime("2026-12-24T21:30:00Z")).toBe("Friday, 25 December 2026 at 12:30 am");
  });

  it("shows the latest photo large, and another when chosen", () => {
    showGallery(photos);
    expect(screen.getByRole("img", { name: /6:10 am/ })).toHaveAttribute("src", "full-new");
    expect(screen.getByText("Latest photo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /12:30 am/ }));
    expect(screen.getByRole("img", { name: /12:30 am/ })).toHaveAttribute("src", "full-old");
    expect(screen.queryByText("Latest photo")).toBeNull();
  });

  it("leaves Club home alone while the gallery is empty", () => {
    expect(showGallery([]).container).toBeEmptyDOMElement();
  });

  it("warns before older photos are deleted to make room", () => {
    render(<PhotoPicker count={6} />);
    const choose = (count: number) =>
      fireEvent.change(screen.getByLabelText("Photos"), {
        target: { files: Array.from({ length: count }, () => new File(["x"], "a.jpg")) },
      });
    choose(1);
    expect(screen.queryByRole("status")).toBeNull();
    choose(3);
    expect(screen.getByRole("status")).toHaveTextContent("permanently deletes the oldest 2.");
    choose(8);
    expect(screen.getByRole("alert")).toHaveTextContent("Choose up to 7 photos at a time.");
  });
});
