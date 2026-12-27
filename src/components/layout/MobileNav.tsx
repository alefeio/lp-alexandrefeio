"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { navigation } from "@/data/navigation";
import { ContactLink } from "@/components/ui/ContactLink";
import { Wordmark } from "@/components/ui/Wordmark";
import { AccountNav } from "@/components/layout/AccountNav";

export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);

  function openMenu() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setOpen(true);
  }

  function closeMenu() {
    dialogRef.current?.close();
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border xl:hidden"
        aria-expanded={open}
        aria-controls="menu-mobile"
        onClick={openMenu}
      >
        <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
        <span className="sr-only">Abrir menu</span>
      </button>

      <dialog
        ref={dialogRef}
        id="menu-mobile"
        className="nav-dialog"
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
      >
        <div className="flex min-h-full flex-col px-5 py-4">
          <div className="flex items-center justify-between gap-4">
            <p id={titleId} className="min-w-0 text-base text-foreground">
              <Wordmark />
            </p>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-lg border border-border"
              onClick={closeMenu}
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
              <span className="sr-only">Fechar menu</span>
            </button>
          </div>

          <div className="mt-6">
            <ContactLink location="mobile_menu" channel="whatsapp" className="w-full" onClick={closeMenu}>Conversar no WhatsApp</ContactLink>
          </div>
          <nav className="mt-5" aria-label="Mobile">
            <ul className="flex flex-col">
              {navigation.map((item) => (
                <li key={item.href} className="border-b border-border">
                  <Link
                    href={item.href}
                    className="flex min-h-12 items-center text-lg font-semibold tracking-tight"
                    onClick={closeMenu}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-8 border-t border-border pt-6">
            <AccountNav signedIn={signedIn} source="public_header" compact onNavigate={closeMenu} />
          </div>

        </div>
      </dialog>
    </>
  );
}
