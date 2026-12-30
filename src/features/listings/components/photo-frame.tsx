import Image from "next/image";

/** The solid color blocks that can sit behind a photo or a row of them. */
export const FRAME_SHADOWS = {
  magenta: "shadow-block-magenta",
  teal: "shadow-block-teal",
  violet: "shadow-block-violet",
  pink: "shadow-block-pink",
  none: "",
} as const;

export type FrameColor = keyof typeof FRAME_SHADOWS;

const ROTATION: readonly FrameColor[] = ["magenta", "teal", "violet", "pink"];

/** Picks the block color for the nth photo in a row, so neighbors differ. */
export function rotateFrameColor(index: number): FrameColor {
  return ROTATION[index % ROTATION.length] ?? "magenta";
}

type PhotoFrameProps = {
  /** Leave it out to show an empty frame. */
  photo?: { url: string; description: string };
  color: FrameColor;
  /** How wide the photo is shown, so the browser downloads a fitting size. */
  sizes: string;
  /** Shows the whole photo instead of filling the frame. */
  showWhole?: boolean;
  /** Loads the photo at once. Use it for the main photo of a page. */
  isMain?: boolean;
};

/** A seller's photo on a pale backdrop with a black outline and a solid color block behind. */
export function PhotoFrame({ photo, color, sizes, showWhole, isMain }: PhotoFrameProps) {
  return (
    <div className={`relative size-full border-2 border-ink bg-mist ${FRAME_SHADOWS[color]}`}>
      {photo && (
        <Image
          src={photo.url}
          alt={photo.description}
          fill
          sizes={sizes}
          loading={isMain ? "eager" : "lazy"}
          fetchPriority={isMain ? "high" : undefined}
          className={showWhole ? "object-contain" : "object-cover"}
        />
      )}
    </div>
  );
}
