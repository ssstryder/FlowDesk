import type { FileEntry, RuleInput } from "@/types/ipc";
import { extensionOf } from "./paths";

export const emptyRule = (): RuleInput => ({
  id: null,
  name: "",
  description: "",
  enabled: true,
  locationIds: [],
  match: "all",
  conditions: [{ type: "condition", field: "extension", op: "equals", value: "" }],
  actions: [],
});

/** A starting point for "create rule from this file". The user still reviews and saves it. */
export function ruleFromFile(file: { name: string; locationId?: string | null } | FileEntry): RuleInput {
  const ext = extensionOf(file.name);
  return {
    ...emptyRule(),
    name: ext ? `.${ext}` : file.name,
    locationIds: file.locationId ? [file.locationId] : [],
    conditions: [
      ext
        ? { type: "condition", field: "extension", op: "equals", value: ext }
        : { type: "condition", field: "name", op: "equals", value: file.name },
    ],
  };
}
export interface RulePrefillState {
  prefill?: RuleInput;
}
