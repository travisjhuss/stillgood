import type { ShopParams } from "../shop-filters";

type KeptParamsProps = {
  params: ShopParams;
  /** The parts this form sets itself, or that should start again. */
  except: readonly string[];
};

/** Hidden fields that carry the other choices along when one shop form is sent. */
export function KeptParams({ params, except }: KeptParamsProps) {
  return Object.entries(params)
    .filter(([name]) => !except.includes(name))
    .map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />);
}
