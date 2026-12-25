// SPIKE, throwaway: does @knocklabs/react render/hydrate under React Router SSR?
import { useRef, useState } from "react";
import {
  KnockProvider,
  KnockFeedProvider,
  NotificationIconButton,
  NotificationFeedPopover,
} from "@knocklabs/react";
import "@knocklabs/react/dist/index.css";

export default function KnockSsrSpike() {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className="p-8">
      <p>knock-ssr spike</p>
      <KnockProvider apiKey="pk_test_dummy" userId="1">
        <KnockFeedProvider feedId="00000000-0000-0000-0000-000000000000">
          <NotificationIconButton ref={ref} onClick={() => setOpen(!open)} />
          <NotificationFeedPopover
            buttonRef={ref}
            isVisible={open}
            onClose={() => setOpen(false)}
          />
        </KnockFeedProvider>
      </KnockProvider>
    </div>
  );
}
