import { useOutletFilter } from "@/hooks/use-outlet-filter";

import { OutletSelect } from "./outlet-select";

export function OutletFilter() {
  const { outletId, selectOutlet, outlets, error, retry } = useOutletFilter();
  return <OutletSelect allowAll items={outlets} value={outletId} onChange={selectOutlet} error={error} retry={retry} />;
}
