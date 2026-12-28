import type { EditorialContent, EditorialKey, EditorialLocale } from "@/lib/editorial/editorialFields";

const sections: [EditorialKey, string, string][] = [
  ["history", "Histoire de l’appellation", "Historia de la denominación"],
  ["terroir", "Terroirs et climats", "Terruños y climas"],
  ["characteristics", "Caractéristiques des vins", "Características de los vinos"],
  ["producers", "Producteurs emblématiques", "Productores emblemáticos"],
  ["aging", "Potentiel de garde", "Potencial de guarda"],
  ["opinion", "L’Avis The Wine Watchers", "La opinión de The Wine Watchers"],
  ["sources", "Sources documentaires complémentaires", "Fuentes documentales complementarias"],
];

export default function AppellationEditorialSections({ content, locale }: {
  content: EditorialContent; locale: EditorialLocale;
}) {
  const visible = sections.filter(([key]) => Boolean(content[key]?.trim()));
  if (!visible.length) return null;
  return (
    <section className="mt-8 max-w-5xl space-y-6">
      {visible.map(([key, fr, es]) => (
        <div key={key} className={key === "opinion" ? "rounded-[1.75rem] border border-[#d8b56d]/45 bg-[#fffaf3] p-6 shadow-sm md:p-8" : ""}>
          <h2 className={key === "opinion" ? "text-sm uppercase tracking-[0.18em] text-[#8a6a2f]" : "font-serif text-2xl text-[#3b1f1f]"}>
            {locale === "fr" ? fr : es}
          </h2>
          <p className="mt-3 whitespace-pre-line break-words leading-8 text-[#6d5b50]">{content[key]}</p>
        </div>
      ))}
    </section>
  );
}
