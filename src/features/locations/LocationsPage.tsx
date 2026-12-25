import { FolderPlus, LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Segmented } from "@/components/ui/Segmented";
import { StandardLocations } from "@/components/widgets/StandardLocations";
import { useLocations } from "@/hooks/queries";
import { useRouteState } from "@/hooks/useRouteState";
import { cn } from "@/lib/cn";
import { LocationCard } from "./LocationCard";
import { LocationEditor } from "./LocationEditor";

export default function LocationsPage() {
  const { t } = useTranslation();
  const query = useLocations();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  useRouteState<{ edit?: string }>(({ edit }) => edit && setEditing(edit));
  const [view, setView] = useState<"cards" | "list">("cards");
  const current = query.data?.find((l) => l.id === editing);
  const addButton = (
    <Button variant="primary" icon={FolderPlus} onClick={() => setAdding(true)}>
      {t("locations.add")}
    </Button>
  );
  return (
    <Page
      title={t("nav.locations")}
      description={t("locations.intro")}
      actions={
        <>
          <Segmented
            label={t("locations.view")}
            value={view}
            onChange={setView}
            options={[
              { value: "cards", label: t("locations.cards"), icon: LayoutGrid },
              { value: "list", label: t("locations.list"), icon: List },
            ]}
          />
          {addButton}
        </>
      }
    >
      <QueryView query={query}>
        {(locations) =>
          locations.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={FolderPlus}
                title={t("locations.empty")}
                body={t("locations.emptyBody")}
                action={addButton}
              />
            </div>
          ) : (
            <div className={cn("grid gap-3", view === "cards" && "grid-cols-[repeat(auto-fill,minmax(330px,1fr))]")}>
              {locations.map((l) => (
                <LocationCard
                  key={l.id}
                  location={l}
                  all={locations}
                  list={view === "list"}
                  onEdit={() => setEditing(l.id)}
                />
              ))}
            </div>
          )
        }
      </QueryView>
      {adding && (
        <Dialog
          title={t("locations.add")}
          description={t("locations.addHint")}
          onClose={() => setAdding(false)}
          footer={<Button onClick={() => setAdding(false)}>{t("common.done")}</Button>}
        >
          <StandardLocations />
        </Dialog>
      )}
      {current && <LocationEditor key={current.id} location={current} onClose={() => setEditing(null)} />}
    </Page>
  );
}
