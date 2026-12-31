"use client";

import { useRef, useState } from "react";
import { Button } from "./button";
import { TextField } from "./field";

type CopyLinkProps = { id: string; label: string; url: string; hint?: string };

/** A link to keep, with a button that copies it. It can also be selected by hand. */
export function CopyLink({ id, label, url, hint }: CopyLinkProps) {
  const [status, setStatus] = useState("");
  const field = useRef<HTMLDivElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch {
      // Some browsers refuse. Selecting it leaves only one step to do by hand.
      field.current?.querySelector("input")?.select();
      setStatus("Copy the selected link.");
    }
  }

  return (
    <div ref={field} className="flex flex-col gap-4">
      <TextField
        id={id}
        label={label}
        value={url}
        hint={hint}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <Button variant="outline" onClick={copy}>
        Copy link
      </Button>
      <p role="status" className="text-small">
        {status}
      </p>
    </div>
  );
}
