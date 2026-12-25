import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, IconButton } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/Fields";
import { errorText } from "@/lib/errors";
import { api } from "@/services/api";
import { toast } from "@/stores/toast";

/**
 * The key only lives in this component until it is handed to the Keychain.
 * It deliberately bypasses the query library, which would keep it in its mutation cache.
 */
export function KeyInput({ replace, onSaved }: { replace?: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const [key, setKey] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await api.setAiKey(key.trim());
      setKey("");
      setVisible(false);
      toast("success", t("ai.keyStored"));
      onSaved();
    } catch (e) {
      toast("error", errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (key.trim()) void save();
      }}
    >
      <TextInput
        type={visible ? "text" : "password"}
        value={key}
        onChange={setKey}
        aria-label={t("ai.keyLabel")}
        placeholder={t(replace ? "ai.keyReplace" : "ai.keyPlaceholder")}
        autoComplete="off"
        className="min-w-0 flex-1 font-mono"
      />
      <IconButton
        icon={visible ? EyeOff : Eye}
        label={t(visible ? "ai.hideKey" : "ai.showKey")}
        onClick={() => setVisible(!visible)}
      />
      <Button type="submit" variant="primary" disabled={!key.trim()} busy={busy}>
        {t("ai.saveKey")}
      </Button>
    </form>
  );
}
