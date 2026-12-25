import { FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PathText } from "@/components/ui/PathText";
import { SystemDestinations } from "@/components/widgets/SystemDestinations";
import { useDestinations, useProfiles } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useProfileName } from "@/hooks/useProfileName";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { AuthorizedDestination, ProtectionProfile } from "@/types/ipc";
import { ProfileEditor } from "./ProfileEditor";

export function SecuritySection() {
  return (
    <>
      <Profiles />
      <Destinations />
    </>
  );
}

function Profiles() {
  const { t } = useTranslation();
  const query = useProfiles();
  const nameOf = useProfileName();
  const [editing, setEditing] = useState<ProtectionProfile | null>(null);
  const remove = useAction(api.deleteProfile, { success: t("profiles.deleted") });
  const ask = async (p: ProtectionProfile) => {
    if (
      await confirm({
        title: t("profiles.deleteTitle", { name: p.name }),
        body: t("profiles.deleteBody"),
        confirmLabel: t("common.delete"),
        danger: true,
      })
    )
      remove.mutate(p.id);
  };
  return (
    <Card
      title={t("profiles.title")}
      description={t("profiles.hint")}
      actions={
        <Button
          icon={Plus}
          onClick={() =>
            setEditing({ id: "", name: "", builtin: false, entries: [], protectedCategories: [], aiExcluded: false })
          }
        >
          {t("profiles.add")}
        </Button>
      }
    >
      <QueryView query={query} compact>
        {(profiles) => (
          <ul className="divide-y divide-line">
            {profiles.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-medium">
                    {nameOf(p)}
                    {p.builtin && <Badge>{t("profiles.builtin")}</Badge>}
                    {p.aiExcluded && <Badge>{t("extensions.noAi")}</Badge>}
                  </p>
                  <p className="truncate text-sm text-text2">
                    {p.entries.length
                      ? p.entries
                          .slice(0, 8)
                          .map((e) => (e.kind === "extension" ? `.${e.value}` : e.value))
                          .join(", ")
                      : t("profiles.basic")}
                  </p>
                </div>
                <IconButton
                  icon={Pencil}
                  size={13}
                  label={t(p.builtin ? "profiles.copyNamed" : "profiles.editNamed", { name: nameOf(p) })}
                  onClick={() =>
                    setEditing(
                      p.builtin ? { ...p, id: "", builtin: false, name: t("profiles.copyOf", { name: nameOf(p) }) } : p,
                    )
                  }
                />
                {!p.builtin && (
                  <IconButton
                    icon={Trash2}
                    size={13}
                    label={t("profiles.deleteNamed", { name: p.name })}
                    onClick={() => void ask(p)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {editing && <ProfileEditor key={editing.id || "new"} initial={editing} onClose={() => setEditing(null)} />}
    </Card>
  );
}

function Destinations() {
  const { t } = useTranslation();
  const query = useDestinations();
  const refresh = () => void query.refetch();
  const pick = useAction(() => api.pickDestination(), { onSuccess: refresh });
  const remove = useAction(api.removeDestination, { success: t("destination.removed"), onSuccess: refresh });
  const ask = async (d: AuthorizedDestination) => {
    if (
      await confirm({
        title: t("destination.removeTitle", { name: d.label }),
        body: t("destination.removeBody"),
        confirmLabel: t("common.remove"),
      })
    )
      remove.mutate(d.id);
  };
  return (
    <Card
      title={t("destination.title")}
      description={t("destination.hint")}
      actions={
        <Button icon={FolderPlus} busy={pick.isPending} onClick={() => pick.mutate()}>
          {t("destination.add")}
        </Button>
      }
    >
      <SystemDestinations />
      <QueryView query={query} compact>
        {(list) =>
          list.length === 0 ? (
            <EmptyState compact icon={FolderPlus} title={t("destination.empty")} />
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {list.map((d) => (
                <li key={d.id} className="flex items-center gap-3 py-1.5">
                  <span className="w-40 shrink-0 truncate font-medium">{d.label}</span>
                  <PathText path={d.path} className="flex-1" />
                  {(d.unconfirmed || !d.exists) && (
                    <Badge tone="warning">{t(d.unconfirmed ? "destination.unconfirmed" : "destination.missing")}</Badge>
                  )}
                  <IconButton
                    icon={Trash2}
                    size={13}
                    label={t("common.removeItem", { item: d.label })}
                    onClick={() => void ask(d)}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </Card>
  );
}
