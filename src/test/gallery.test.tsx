import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ClubGallery, HeroPhoto } from "@/components/club/club-gallery";
import { photoTime, type GalleryPhoto } from "@/lib/gallery";
import { PhotoPicker } from "@/routes/gallery";

const photos: GalleryPhoto[] = [
  { id: "new", addedAt: "2026-12-25T03:10:00Z", thumbnail: "data:image/jpeg;base64,bmV3" },
  { id: "old", addedAt: "2026-12-24T21:30:00Z", thumbnail: "data:image/jpeg;base64,b2xk" },
];

// The carousel needs these, and jsdom has neither.
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("IntersectionObserver", Observer);
vi.stubGlobal("ResizeObserver", Observer);

function showHome(gallery: GalleryPhoto[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(["gallery"], gallery);
  for (const photo of gallery) client.setQueryData(["gallery-photo", photo.id], `full-${photo.id}`);
  return render(
    <QueryClientProvider client={client}>
      <div data-testid="top">
        <HeroPhoto />
      </div>
      <ClubGallery />
    </QueryClientProvider>,
  );
}

describe("Gallery", () => {
  it("tells the date and time in Riyadh", () => {
    expect(photoTime("2026-12-25T03:10:00Z")).toBe("Friday, 25 December 2026 at 6:10 am");
    // Already the next day in Riyadh.
    expect(photoTime("2026-12-24T21:30:00Z")).toBe("Friday, 25 December 2026 at 12:30 am");
  });

  it("puts the latest photo at the top and the others in the gallery section", () => {
    showHome(photos);
    const top = within(screen.getByTestId("top"));
    expect(top.getByRole("img", { name: /6:10 am/ })).toHaveAttribute("src", "full-new");
    expect(top.getByText("Friday, 25 December 2026 at 6:10 am")).toBeInTheDocument();
    const section = within(screen.getByRole("region", { name: "Club gallery" }));
    expect(section.getByRole("img", { name: /12:30 am/ })).toHaveAttribute("src", "full-old");
    expect(section.queryByRole("img", { name: /6:10 am/ })).toBeNull();
  });

  it("keeps the default picture while the gallery is empty", () => {
    showHome([]);
    expect(screen.getByRole("img", { name: /football on a green pitch/ })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Club gallery" })).toBeNull();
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
