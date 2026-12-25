"use client";
import { useParams } from "next/navigation";

const TEXT = {
  en: { title: "Something stopped the flow.", text: "The page couldn’t be shown. Your files aren’t affected.", retry: "Try again" },
  "pt-PT": { title: "Algo interrompeu o fluxo.", text: "Não foi possível mostrar a página. Os teus ficheiros não foram afetados.", retry: "Tentar de novo" },
};
/** Written without the translation provider, which may be the very thing that failed. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { locale } = useParams<{ locale: string }>();
  const t = locale === "pt-PT" ? TEXT["pt-PT"] : TEXT.en;
  return (
    <section className="wrap grid min-h-[80svh] place-content-center justify-items-center text-center">
      <h1 className="h2">{t.title}</h1>
      <p className="lede mt-5">{t.text}</p>
      <button type="button" onClick={reset} className="btn btn-primary btn-lg mt-8">
        {t.retry}
      </button>
    </section>
  );
}
