import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MemberPhotoActions } from "@/components/club/member-photo";
import { ClubContext } from "@/hooks/use-club";
import { previewClub, previewMembers } from "@/lib/club-preview";
import { cropSquare } from "@/lib/member-photos";
import * as photos from "@/lib/member-photos";

vi.mock("@/lib/member-photos", async (original) => ({
  ...(await original<typeof photos>()),
  loadPhotos: vi.fn(),
  preparePhoto: vi.fn(),
  savePhoto: vi.fn(),
  removePhoto: vi.fn(),
}));

const member = previewMembers[1]!;
const photo = "data:image/jpeg;base64,AAAA";
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ClubContext
        value={{
          ...previewClub,
          mode: "live",
          viewer: { memberId: member.id, isAdmin: false },
        }}
      >
        <MemberPhotoActions member={member} />
      </ClubContext>
    </QueryClientProvider>,
  );
const choose = () =>
  fireEvent.change(screen.getByLabelText("Photo"), {
    target: { files: [new File(["x"], "me.jpg", { type: "image/jpeg" })] },
  });

describe("Profile photos", () => {
  beforeEach(() => vi.resetAllMocks());

  it("keeps the largest square, nearer the top of a tall photo", () => {
    expect(cropSquare(400, 300)).toEqual({ x: 50, y: 0, size: 300 });
    expect(cropSquare(300, 500)).toEqual({ x: 0, y: 50, size: 300 });
  });

  it("previews and saves a chosen photo, then offers to change or remove it", async () => {
    vi.mocked(photos.loadPhotos)
      .mockResolvedValueOnce({})
      .mockResolvedValue({ [member.id]: photo });
    vi.mocked(photos.preparePhoto).mockResolvedValue(photo);
    show();
    fireEvent.click(screen.getByRole("button", { name: "Add photo" }));
    choose();
    const preview = await screen.findByAltText("How the photo will look");
    expect(preview).toHaveAttribute("src", photo);
    fireEvent.submit(preview.closest("form")!);
    expect(await screen.findByRole("button", { name: "Change photo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove photo" })).toBeInTheDocument();
    const [memberId, form] = vi.mocked(photos.savePhoto).mock.calls[0]!;
    expect([memberId, form.get("photo")]).toEqual([member.id, photo]);
  });

  it("explains a picture that can't be opened and doesn't let it be saved", async () => {
    vi.mocked(photos.loadPhotos).mockResolvedValue({});
    const { ClubError } = await import("@/lib/club-actions");
    vi.mocked(photos.preparePhoto).mockRejectedValue(new ClubError("Can’t be opened."));
    show();
    fireEvent.click(screen.getByRole("button", { name: "Add photo" }));
    choose();
    expect(await screen.findByRole("alert")).toHaveTextContent("Can’t be opened.");
    await waitFor(() => expect(screen.getByRole("button", { name: "Save photo" })).toBeDisabled());
  });
});
