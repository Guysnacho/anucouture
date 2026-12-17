"use client";

import { useState } from "react";
import { buildFrameDocument, hasRemoteContent } from "@/lib/mail/html";

/**
 * Incoming mail is untrusted, so it is shown in a frame with no scripts and no
 * access to this page. Remote images stay off until asked for: loading one tells
 * the sender the message was opened.
 */
export function EmailFrame({ html }: { html: string }) {
  const [images, setImages] = useState(false);
  return (
    <div className="space-y-2">
      {!images && hasRemoteContent(html) && (
        <button type="button" onClick={() => setImages(true)} className="text-xs text-gold underline underline-offset-4">
          Load remote images (the sender can tell)
        </button>
      )}
      <iframe
        key={String(images)}
        title="Email content"
        srcDoc={buildFrameDocument(html, { allowImages: images })}
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        className="h-[28rem] w-full border border-white/10 bg-white"
      />
    </div>
  );
}
