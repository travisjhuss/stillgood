import Image from "next/image";

type StorePhotoProps = {
  photo: { url: string; description: string };
  /** How wide the photo is shown, so the browser downloads a fitting size. */
  sizes: string;
  /** Loads the photo at once. Use it for the main photo of a page. */
  isMain?: boolean;
};

/** A seller's photo in their store's own frame. PhotoFrame is the marketplace version. */
export function StorePhoto({ photo, sizes, isMain }: StorePhotoProps) {
  return (
    <div className="store-frame relative size-full overflow-hidden bg-mist">
      <Image
        src={photo.url}
        alt={photo.description}
        fill
        sizes={sizes}
        loading={isMain ? "eager" : "lazy"}
        fetchPriority={isMain ? "high" : undefined}
        // Otherwise a mouse picks the picture up instead of swiping it.
        draggable={false}
        // Sellers' photos are tall, so a wide frame crops them. Keep the top, where collars are.
        className="object-cover object-[50%_20%]"
      />
    </div>
  );
}
