import { HardDrive } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bars, type Bar } from "@/components/charts/Bars";
import { Donut } from "@/components/charts/Donut";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Card, Stat } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { IndexButton } from "@/components/widgets/IndexButton";
import { VolumeBar } from "@/components/widgets/VolumeBar";
import { useStorage } from "@/hooks/queries";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { useLocationName } from "@/hooks/useLocationName";
import { topWithRest } from "@/lib/activity";
import { chartColor } from "@/lib/color";
import type { StorageOverview } from "@/types/ipc";
import { FolderExplorer } from "./FolderExplorer";

export default function StoragePage() {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useStorage();
  return (
    <Page
      title={t("nav.storage")}
      description={
        query.data?.lastIndexedAt
          ? t("storage.updated", { when: f.relative(query.data.lastIndexedAt) })
          : t("dashboard.notAnalyzed")
      }
      actions={<IndexButton />}
    >
      <Notice>{t("storage.coverage")}</Notice>
      <QueryView query={query}>
        {(s) => (
          <>
            <div className="grid gap-4 min-[1080px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Card title={t("storage.volumes")}>
                <div className="space-y-4">
                  {s.volumes.map((v) => (
                    <VolumeBar
                      key={v.mountPoint}
                      volume={v}
                      indexed={s.volumes.length === 1 ? s.indexedSize : undefined}
                    />
                  ))}
                </div>
              </Card>
              <Card title={t("storage.inYourLocations")}>
                <div className="grid grid-cols-3 gap-4">
                  <Stat label={t("storage.fileCount")} value={f.num(s.indexedFiles)} />
                  <Stat label={t("storage.logical")} value={f.bytes(s.indexedSize)} />
                  <Stat label={t("storage.allocated")} value={f.bytes(s.indexedAllocated)} />
                </div>
                <p className="mt-2 text-sm text-text2">{t("storage.sizeHint")}</p>
              </Card>
            </div>
            {s.indexedFiles === 0 ? (
              <Card>
                <EmptyState
                  icon={HardDrive}
                  title={t("dashboard.notAnalyzed")}
                  body={t("dashboard.notAnalyzedBody")}
                  action={<IndexButton primary />}
                />
              </Card>
            ) : (
              <>
                <FolderExplorer />
                <Breakdown data={s} />
              </>
            )}
          </>
        )}
      </QueryView>
    </Page>
  );
}

type By = "category" | "extension" | "location";
function Breakdown({ data: s }: { data: StorageOverview }) {
  const { t } = useTranslation();
  const f = useFormat();
  const c = useCategories();
  const locationName = useLocationName();
  const [by, setBy] = useState<By>("category");
  const raw =
    by === "category"
      ? s.byCategory.map((x) => ({
          id: x.categoryId,
          label: c.fullName(x.categoryId),
          size: x.size,
          count: x.count,
          color: c.color(x.categoryId),
        }))
      : by === "extension"
        ? s.byExtension.map((x) => ({
            id: x.extension,
            label: x.extension ? `.${x.extension}` : t("files.noExtension"),
            size: x.size,
            count: x.count,
            color: "",
          }))
        : s.byLocation.map((x) => ({
            id: x.locationId,
            label: locationName(x.locationId),
            size: x.size,
            count: x.count,
            color: "",
          }));
  const { top, rest } = topWithRest(raw, (x) => x.size, 10);
  const rows = top.map((x, i) => ({ ...x, color: x.color || chartColor(i) }));
  const bars: Bar[] = rows.map((x) => ({
    id: x.id,
    label: x.label,
    value: x.size,
    color: x.color,
    text: `${f.bytes(x.size)} · ${t("common.files", { count: x.count, n: f.num(x.count) })}`,
  }));
  const head = rows.slice(0, 6);
  const other = [...rows.slice(6), ...rest].reduce((n, x) => n + x.size, 0);
  const slices = head.map((x) => ({
    id: x.id,
    label: x.label,
    value: x.size,
    color: x.color,
    text: f.percent(s.indexedSize ? x.size / s.indexedSize : 0),
  }));
  if (other > 0)
    slices.push({
      id: "__other",
      label: t("dashboard.other"),
      value: other,
      color: "var(--cat-8)",
      text: f.percent(s.indexedSize ? other / s.indexedSize : 0),
    });
  return (
    <Card
      title={t("storage.breakdown")}
      actions={
        <Segmented
          label={t("storage.groupBy")}
          value={by}
          onChange={setBy}
          options={(["category", "extension", "location"] as const).map((v) => ({
            value: v,
            label: t(`storage.by.${v}`),
          }))}
        />
      }
    >
      <div className="grid items-start gap-8 min-[1080px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Donut slices={slices} center={f.bytes(s.indexedSize)} caption={t("dashboard.indexed")} max={7} />
        <Bars bars={bars} />
      </div>
    </Card>
  );
}
