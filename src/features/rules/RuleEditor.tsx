import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox, TextInput } from "@/components/ui/Fields";
import { PathText } from "@/components/ui/PathText";
import { useLocations } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useUnsaved } from "@/hooks/useUnsaved";
import { useFormat } from "@/hooks/useFormat";
import { ruleProblems } from "@/lib/ruleModel";
import { api } from "@/services/api";
import type { RuleInput } from "@/types/ipc";
import { ActionList } from "./ActionList";
import { ConditionGroup } from "./ConditionGroup";

export function RuleEditor({ initial, onClose }: { initial: RuleInput; onClose: () => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const locations = useLocations().data ?? [];
  const [rule, setRule] = useState<RuleInput>(() => {
    const { id, name, description, enabled, locationIds, match, conditions, actions } = initial;
    return { id, name, description, enabled, locationIds, match, conditions, actions };
  });
  const close = useUnsaved(rule, onClose);
  const [touched, setTouched] = useState(false);
  const test = useAction(api.testRule);
  const save = useAction(api.saveRule, { success: t("rules.saved"), onSuccess: onClose });
  const set = (patch: Partial<RuleInput>) => {
    setRule((r) => ({ ...r, ...patch }));
    test.reset();
  };
  const problems = ruleProblems(rule);
  const submit = () => (problems.length ? setTouched(true) : save.mutate({ ...rule, name: rule.name.trim() }));
  const toggleLocation = (id: string, on: boolean) =>
    set({ locationIds: on ? [...rule.locationIds, id] : rule.locationIds.filter((x) => x !== id) });
  return (
    <Dialog
      size="xl"
      title={t(rule.id ? "rules.edit" : "rules.add")}
      onClose={close}
      footer={
        <>
          {touched && problems.length > 0 && (
            <p role="alert" className="mr-auto text-warning-text">
              {t("rules.missing", { items: problems.map((p) => t(`rules.problems.${p}`)).join(", ") })}
            </p>
          )}
          <Button
            icon={FlaskConical}
            disabled={problems.some((p) => p !== "name")}
            busy={test.isPending}
            onClick={() => test.mutate({ ...rule, name: rule.name.trim() || t("rules.add") })}
          >
            {t("rules.test")}
          </Button>
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button variant="primary" busy={save.isPending} onClick={submit}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <label>
            <span className="mb-1 block text-text2">{t("common.name")}</span>
            <TextInput
              data-autofocus
              value={rule.name}
              onChange={(name) => set({ name })}
              className="w-full"
              placeholder={t("rules.namePlaceholder")}
            />
          </label>
          <label>
            <span className="mb-1 block text-text2">{t("rules.description")}</span>
            <TextInput value={rule.description} onChange={(description) => set({ description })} className="w-full" />
          </label>
        </div>
        <section aria-label={t("rules.ifTitle")}>
          <h3 className="mb-2 font-semibold">{t("rules.ifTitle")}</h3>
          <ConditionGroup
            match={rule.match}
            conditions={rule.conditions}
            onChange={(match, conditions) => set({ match, conditions })}
          />
        </section>
        <section aria-label={t("rules.thenTitle")}>
          <h3 className="mb-2 font-semibold">{t("rules.thenTitle")}</h3>
          <ActionList actions={rule.actions} onChange={(actions) => set({ actions })} />
        </section>
        <section aria-label={t("nav.locations")}>
          <h3 className="mb-2 font-semibold">{t("rules.where")}</h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Checkbox checked={rule.locationIds.length === 0} onChange={(on) => on && set({ locationIds: [] })}>
              {t("rules.allLocations")}
            </Checkbox>
            {locations.map((l) => (
              <Checkbox
                key={l.id}
                checked={rule.locationIds.includes(l.id)}
                onChange={(on) => toggleLocation(l.id, on)}
              >
                {l.name}
              </Checkbox>
            ))}
          </div>
        </section>
        {test.data && (
          <section aria-live="polite" className="rounded-md border border-line bg-inset p-3">
            <p className="font-medium">
              {t("rules.testResult", { matched: f.num(test.data.matched), total: f.num(test.data.total) })}
            </p>
            <p className="text-sm text-text2">{t("rules.testHint")}</p>
            {test.data.sample.length > 0 && (
              <ul className="mt-2 max-h-36 space-y-1 overflow-auto">
                {test.data.sample.map((x) => (
                  <li key={x.path} className="grid grid-cols-2 gap-3">
                    <span className="truncate">{x.name}</span>
                    <PathText path={x.path} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </Dialog>
  );
}
