import { useOutlets } from "@/hooks/use-outlets";
import { useOutletStore } from "@/store/outlet-store";

import { OutletSelect } from "./outlet-select";

export function OutletFilter() {
  const selected = useOutletStore((state) => state.selectedOutletId);
  const select = useOutletStore((state) => state.select);
  const { value, error, retry } = useOutlets();
  return <OutletSelect allowAll items={value} value={selected} onChange={select} error={error} retry={retry} />;
}
