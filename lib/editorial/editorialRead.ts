import { cache } from "react";
import { supabase } from "@/lib/supabaseClient";
import { parseEditorial, editorialKeyPattern, type EditorialLocale, type EditorialContent } from "./editorialFields";

// A failed optional lookup must never take down the original public page.
export const readAppellationEditorial = cache(async function (
  slug: string, locale: EditorialLocale
): Promise<EditorialContent> {
  if (!editorialKeyPattern.test(slug)) return {};
  try {
    const { data, error } = await supabase.from("appellation_editorial")
      .select("content").eq("slug", slug).eq("locale", locale).maybeSingle();
    if (error) {
      console.error("Lecture contenu appellation :", error.code);
      return {};
    }
    return parseEditorial(data?.content);
  } catch {
    return {};
  }
});
