#!/usr/bin/env python3
"""Jalankan dari root project: python3 resolve_conflicts.py
ours = feat/adjust-uiux, theirs = main. Tidak ada file yang ditulis kalau ada yang tidak cocok."""
import re, sys
from pathlib import Path

HUNK = re.compile(r"^<<<<<<< [^\n]*\n(.*?)^=======\n(.*?)^>>>>>>> [^\n]*\n", re.M | re.S)
OURS = lambda o, t: o
THEIRS = lambda o, t: t
def text(s): return lambda o, t: s

FILES = {
 "src/app/(auth)/login.tsx": ([text(
   'import { useDevice } from "@/store/device-store";\n'
   'import { useOnboarding } from "@/store/onboarding-store";\n'
   'import { useAuthStore } from "@/store/session-store";\n')], []),

 "src/app/(main)/home.tsx": ([
   text('import { AppText, BalanceToggle, BottomSheet, Button, confirmDialog, EmptyState, FlatRow, Icon, Logo, Notice, ScheduleStepper, Segmented, SheetOption, SummaryCard } from "@/components/ui";\n'),
   text('import { useAuthStore, withSession } from "@/store/session-store";\nimport { colors, fonts, radius, shadow } from "@/theme";\n'),
   THEIRS,  # tanpa guard tab, sudah diatur opsi enabled
   OURS,    # kartu transaksi versi UI/UX baru
  ], [('{hide ? "Rp••••••" : todayTotal === undefined ? "—" : rupiah(todayTotal)}',
       '{todayTotal === undefined ? "—" : money(todayTotal)}')]),

 "src/app/(main)/transactions/index.tsx": ([text(
   'import { AppText, BalanceToggle, Button, EmptyState, FilterDropdown, FlatRow, Icon, Screen } from "@/components/ui";\n')], []),

 "src/components/home/revenue-chart.tsx": ([OURS], [("rupiah(total)", "money(total)")]),

 "src/app/qris-cpm/index.tsx": ([text(
   "  const { outletId: requestedOutlet, resume, amount: requestedAmount } = useLocalSearchParams<{ outletId?: string; resume?: string; amount?: string }>();\n"
   "  const user = useAuthStore((state) => state.user);\n")], []),

 "src/app/kasir/index.tsx": ([
   text(""),
   OURS,
   text('import { usePullRefresh } from "@/hooks/use-pull-refresh";\nimport { rupiah } from "@/lib/format";\n'),
   text('import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";\nimport { usePos } from "@/store/pos-store";\n'),
   OURS,
   lambda o, t: o + "  const productsPull = usePullRefresh(list.refresh);\n",
   OURS,
   OURS,
  ], [("refreshControl={<RefreshControl refreshing={false} onRefresh={list.refresh}",
       "refreshControl={<RefreshControl refreshing={productsPull.refreshing} onRefresh={productsPull.onRefresh}")]),
}

results, problems = {}, []
for name, (rules, replacements) in FILES.items():
    path = Path(name)
    if not path.exists():
        problems.append(f"{name}: file tidak ditemukan"); continue
    src = path.read_text(encoding="utf-8")
    found = len(HUNK.findall(src))
    if found != len(rules):
        problems.append(f"{name}: ada {found} konflik, seharusnya {len(rules)}"); continue
    it = iter(rules)
    out = HUNK.sub(lambda m: next(it)(m[1], m[2]), src)
    for old, new in replacements:
        if old not in out:
            problems.append(f"{name}: teks tidak ditemukan: {old}")
        out = out.replace(old, new)
    results[path] = out

if problems:
    sys.exit("Dibatalkan, tidak ada yang diubah:\n" + "\n".join(problems))
for path, out in results.items():
    path.write_text(out, encoding="utf-8")
    print("OK", path)
