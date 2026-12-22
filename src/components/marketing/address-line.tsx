"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

import s from "./address-line.module.css";

/**
 * An e-mail address set as large as a headline: press it to write, or copy
 * it. Under the pointer it speaks up (the headline face widens from 75 to
 * 100 %), which is the only effect it has.
 */
export function AddressLine({ email, subject, body }: { email: string; subject?: string; body?: string }) {
  const [copied, setCopied] = useState(false);
  const addressRef = useRef<HTMLAnchorElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [name, domain] = email.split("@");
  const query = [
    subject ? `subject=${encodeURIComponent(subject)}` : null,
    body ? `body=${encodeURIComponent(body)}` : null,
  ].filter(Boolean).join("&");

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2400);
    } catch {
      // No clipboard permission: select the address, so the person's own
      // copy command takes it.
      if (addressRef.current) window.getSelection()?.selectAllChildren(addressRef.current);
    }
  }

  return (
    <div className={s.line}>
      <a ref={addressRef} href={`mailto:${email}${query ? `?${query}` : ""}`} className={`${s.address} focus-ring`}>
        {name}@<wbr />{domain}
      </a>
      <button type="button" onClick={copy} className={`premium-button-secondary focus-ring ${s.copy}`}>
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
        <span className="sr-only"> {email}</span>
      </button>
      <span role="status" className="sr-only">{copied ? `${email} copied` : ""}</span>
    </div>
  );
}
