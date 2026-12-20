"use client";
import { showEs } from "@/lib/seoTww";


import LanguesTWW from "./LanguesTWW";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type NavigationItem = {
  id: string;
  label: string;
  href: string;
  position: number;
  is_active: boolean;
  show_when_logged_out: boolean;
  show_when_logged_in: boolean;
};

function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getSearchTarget(search: string) {
  const normalizedSearch = normalizeSearch(search);

  if (
    normalizedSearch.includes("la tache") ||
    normalizedSearch.includes("tache") ||
    normalizedSearch.includes("richebourg") ||
    normalizedSearch.includes("romanee") ||
    normalizedSearch.includes("conti") ||
    normalizedSearch.includes("drc") ||
    normalizedSearch.includes("saint vivant") ||
    normalizedSearch.includes("romanee saint vivant") ||
    normalizedSearch.includes("rousseau") ||
    normalizedSearch.includes("dujac") ||
    normalizedSearch.includes("leroy") ||
    normalizedSearch.includes("gevrey") ||
    normalizedSearch.includes("chambertin") ||
    normalizedSearch.includes("vosne") ||
    normalizedSearch.includes("bourgogne")
  ) {
    return "bourgogne";
  }

  if (
    normalizedSearch.includes("sassicaia") ||
    normalizedSearch.includes("ornellaia") ||
    normalizedSearch.includes("masseto") ||
    normalizedSearch.includes("italie")
  ) {
    return "italie";
  }

  if (
    normalizedSearch.includes("vega") ||
    normalizedSearch.includes("pingus") ||
    normalizedSearch.includes("espagne")
  ) {
    return "espagne";
  }

  return "bordeaux";
}

function spanishItem(item: NavigationItem) {
 const label=item.label.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
 const url=item.href.replace(/^https?:\/\/(www\.)?thewinewatchers\.com/i,"").replace(/\/$/,"")||"/"
 if(url==="/"||label==="accueil")return {...item,label:"Inicio",href:"/es"}
 if(url==="/boutique"||label==="boutique")return {...item,label:"Tienda",href:"/es/boutique"}
 if(label==="millesimes"||url==="/millesimes")return {...item,label:"Añadas",href:"/es/millesimes"}
 if(url==="/a-propos"||label==="a propos")return {...item,label:"Nosotros",href:"/es/a-propos"}
 if(url==="/contact")return {...item,label:"Contacto",href:"/es/contact"}
 if(url==="/blog"||label==="blog")return {...item,label:"Blog",href:"/es/blog"}
 if(url==="/offres")return {...item,label:"Ofertas",href:"/es/boutique?seccion=ofertas"}
 if(url==="/boutique/primeurs-2025")return {...item,label:"En primeur",href:"/es/boutique?seccion=primeurs"}
 return item
}
export default function Menu(){
 const path=usePathname()||"/"
 const es=showEs && (path==="/es"||path.startsWith("/es/"))
 return <><LanguesTWW/><OriginalMenu es={es}/></>
}
function OriginalMenu({es}:{es:boolean}) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [search, setSearch] = useState("");
  const [navigationItems, setNavigationItems] = useState<NavigationItem[]>([]);

  useEffect(() => {
    async function loadNavigation() {
      const { data, error } = await supabase
        .from("site_navigation")
        .select(
          "id, label, href, position, is_active, show_when_logged_out, show_when_logged_in"
        )
        .eq("is_active", true)
        .order("position", { ascending: true })
        .order("label", { ascending: true });

      if (error) {
        console.error("Impossible de charger le menu :", error);
        return;
      }

      setNavigationItems((data || []) as NavigationItem[]);
    }

    loadNavigation();
  }, []);

  useEffect(() => {
    function hasStoredSupabaseSession() {
      try {
        return Object.keys(window.localStorage).some(
          (key) =>
            key.startsWith("sb-") &&
            key.endsWith("-auth-token") &&
            Boolean(window.localStorage.getItem(key))
        );
      } catch {
        return false;
      }
    }

    function syncLoginState() {
      setIsLoggedIn(hasStoredSupabaseSession());
    }

    syncLoginState();

    window.addEventListener("storage", syncLoginState);
    window.addEventListener("focus", syncLoginState);

    return () => {
      window.removeEventListener("storage", syncLoginState);
      window.removeEventListener("focus", syncLoginState);
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setOpen(false);
    window.location.href = es ? "/es" : "/admin/login";
  };

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanSearch = search.trim();

    if (!cleanSearch) return;

    const targetCategory = getSearchTarget(cleanSearch);

    router.push(
      es ? "/es/boutique?search="+encodeURIComponent(cleanSearch) : `/boutique/${targetCategory}?search=${encodeURIComponent(cleanSearch)}`
    );

    setSearch("");
    setOpen(false);
  }

  const showLoggedOutLinks = isLoggedIn === false;
  const showLoggedInLinks = isLoggedIn === true;

  const visibleNavigationItems = useMemo(() => {
    const visible = navigationItems.filter((item) => {
      if (isLoggedIn === true) {
        return item.show_when_logged_in;
      }

      if (isLoggedIn === false) {
        return item.show_when_logged_out;
      }

      return item.show_when_logged_out || item.show_when_logged_in;
    });
    return es ? visible.map(spanishItem) : visible;
  }, [navigationItems, isLoggedIn, es]);

  return (
    <header lang={es?"es":"fr"} className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-[86px] max-w-7xl items-center justify-between gap-6 px-5 py-3 sm:px-6">
        <Link href={es?"/es":"/"} className="flex shrink-0 items-center gap-3">
          <Image
            src="/images/logo-tww.jpg"
            alt="The Wine Watchers"
            width={120}
            height={120}
            priority
            className="h-14 w-auto object-contain"
          />

          <span className="hidden font-serif text-xl leading-tight tracking-wide text-neutral-900 sm:inline">
            The Wine Watchers
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded border border-neutral-300 px-4 py-2 text-sm uppercase tracking-wide text-neutral-700 xl:hidden"
          aria-expanded={open}
          aria-label={es ? (open?"Cerrar menú":"Abrir menú") : open ? "Fermer le menu" : "Ouvrir le menu"}
        >
          {es?"Menú":"Menu"}
        </button>

        <nav className="hidden items-center justify-end gap-4 whitespace-nowrap text-sm uppercase tracking-wide text-neutral-700 xl:flex">
          {visibleNavigationItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="transition hover:text-[#8B1E2D]"
            >
              {item.label}
            </Link>
          ))}

          {showLoggedOutLinks && (
            <>
              <Link
                href={es?"/es/connexion":"/connexion"}
                className="transition hover:text-[#8B1E2D]"
              >
                {es?"Acceder":"Connexion"}
              </Link>

              <Link
                href={es?"/es/inscription":"/inscription"}
                className="transition hover:text-[#8B1E2D]"
              >
                {es?"Registro":"Inscription"}
              </Link>
            </>
          )}

          {showLoggedInLinks && (
            <Link
              href={es?"/es/mon-compte":"/mon-compte"}
              className="transition hover:text-[#8B1E2D]"
            >
              {es?"Mi cuenta":"Mon compte"}
            </Link>
          )}

          {showLoggedInLinks && (
            <Link
              href={es?"/es/mon-compte#wishlist":"/mon-compte#wishlist"}
              className="transition hover:text-[#8B1E2D]"
            >
              {es?"Favoritos":"Wishlist"}
            </Link>
          )}

          <Link
            href={es?"/es/panier":"/panier"}
            className="rounded-full border border-[#8B1E2D] px-4 py-2 text-[#8B1E2D] transition hover:bg-[#8B1E2D] hover:text-white"
          >
            {es?"Cesta":"Panier"}
          </Link>

          {showLoggedInLinks && (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-[#8B1E2D] px-4 py-2 text-white transition hover:bg-black"
            >
              {es?"Salir":"Déconnexion"}
            </button>
          )}

          <form onSubmit={handleSearch} className="flex items-center">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={es?"Buscar...":"Recherche..."}
              className="w-40 rounded-full border border-[#8B1E2D] bg-white px-4 py-2 text-sm normal-case tracking-normal text-black outline-none placeholder:text-neutral-600 focus:border-black"
            />
          </form>
        </nav>
      </div>

      {open && (
        <nav className="border-t border-neutral-200 bg-white px-6 py-4 text-sm uppercase tracking-wide text-neutral-700 xl:hidden">
          <div className="flex flex-col gap-4">
            {visibleNavigationItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}

            {showLoggedOutLinks && (
              <>
                <Link href={es?"/es/connexion":"/connexion"} onClick={() => setOpen(false)}>
                  {es?"Acceder":"Connexion"}
                </Link>

                <Link href={es?"/es/inscription":"/inscription"} onClick={() => setOpen(false)}>
                  {es?"Registro":"Inscription"}
                </Link>
              </>
            )}

            {showLoggedInLinks && (
              <Link href={es?"/es/mon-compte":"/mon-compte"} onClick={() => setOpen(false)}>
                {es?"Mi cuenta":"Mon compte"}
              </Link>
            )}

            {showLoggedInLinks && (
              <Link
                href={es?"/es/mon-compte#wishlist":"/mon-compte#wishlist"}
                onClick={() => setOpen(false)}
              >
                {es?"Favoritos":"Wishlist"}
              </Link>
            )}

            <Link
              href={es?"/es/panier":"/panier"}
              onClick={() => setOpen(false)}
              className="rounded-full border border-[#8B1E2D] px-4 py-2 text-center text-[#8B1E2D]"
            >
              {es?"Ver la cesta":"Voir le panier"}
            </Link>

            {showLoggedInLinks && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-[#8B1E2D] px-4 py-2 text-center text-white transition hover:bg-black"
              >
                {es?"Cerrar sesión":"Se déconnecter"}
              </button>
            )}

            <form onSubmit={handleSearch} className="flex items-center">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={es?"Buscar...":"Recherche..."}
                className="w-full rounded-full border border-[#8B1E2D] bg-white px-4 py-3 text-sm normal-case tracking-normal text-black outline-none placeholder:text-neutral-600 focus:border-black"
              />
            </form>
          </div>
        </nav>
      )}
    </header>
  );
}
