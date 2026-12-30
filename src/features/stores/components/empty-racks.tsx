import { ButtonLink } from "@/components/ui/button";
import { EmptyMessage } from "@/components/ui/empty-message";
import { STORES_PATH } from "../store-paths";

/** Shown on a store page that has nothing listed. */
export function EmptyRacks() {
  return (
    <EmptyMessage title="Racks are empty" text="This store has nothing listed right now.">
      <ButtonLink variant="outline" href={STORES_PATH}>
        See other stores
      </ButtonLink>
    </EmptyMessage>
  );
}
