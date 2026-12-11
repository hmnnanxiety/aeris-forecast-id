"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart2, BookOpen, ChevronRight, Home, Menu, Wind, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";

const routes = [
  { href: "/", label: "Beranda", subtitle: "Ringkasan sistem", Icon: Home },
  { href: "/estimator", label: "Prakiraan", subtitle: "Prakiraan 48 kota", Icon: Wind },
  { href: "/analytics", label: "Data Uji", subtitle: "Bukti akurasi model", Icon: BarChart2 },
  { href: "/methodology", label: "Metodologi", subtitle: "Arsitektur ilmiah", Icon: BookOpen },
];

export function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <nav className="desktop-links" aria-label="Navigasi utama">
        {routes.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger aria-label="Buka menu navigasi" className="mobile-menu nav-icon">
          <Menu size={20} aria-hidden />
        </SheetTrigger>
        <SheetContent side="top" showCloseButton={false} className="mobile-nav-sheet">
          <div className="mobile-nav-header">
            <SheetTitle className="mobile-nav-title"><span className="wordmark">aeris.</span><span>Menu</span></SheetTitle>
            <SheetClose aria-label="Tutup menu navigasi" className="nav-icon"><X size={20} aria-hidden /></SheetClose>
          </div>
          <nav className="mobile-nav-list" aria-label="Navigasi seluler">
            {routes.map(({ href, label, subtitle, Icon }) => {
              const active = pathname === href;
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                  <Icon size={16} aria-hidden />
                  <span className="mobile-nav-label">{label}<small>{subtitle}</small></span>
                  {active ? <span className="mobile-nav-active">Aktif</span> : <ChevronRight size={16} aria-hidden />}
                </Link>
              );
            })}
          </nav>
          <div className="mobile-nav-footer"><span>aeris-id-spatiotemporal-v3</span><span>48 Kota · Open-Meteo</span></div>
        </SheetContent>
      </Sheet>
    </>
  );
}
