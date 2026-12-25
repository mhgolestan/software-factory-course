// PROTOTYPE, throwaway: answers "what do the bell and feed look like?"
// Mock data only (no Knock, no DB). Mounted from layout.app.tsx behind
// ?variant=a|b|c. Delete this file and the mount when the question is settled.
import { useState } from "react";
import { useSearchParams } from "react-router";
import { Bell, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "~/lib/utils";

type Role = "student" | "instructor" | "admin";
type Item = {
  id: number;
  title: string;
  body: string;
  link: string;
  age: string;
  seen: boolean;
};

let n = 0;
const mk = (title: string, body: string, link: string, age: string, seen = false): Item => ({
  id: ++n, title, body, link, age, seen,
});

// One list per recipient kind, taken from the catalogue (8 Notifications).
const MOCK: Record<string, Item[]> = {
  admin: [
    mk("Refund request to review", "Sam Rivera asked for a refund on Intro to TypeScript.", "/admin/refunds", "2m"),
    mk("Refund failed", "The refund for Priya N. on React Patterns could not be sent. Action needed.", "/admin/refunds", "1h"),
    mk("Refund request to review", "Lee Chan asked for a refund on Advanced SQL.", "/admin/refunds", "3h", true),
  ],
  instructor: [
    mk("New question on a lesson", "Ana asked: \"Why does the loop re-run?\" in Closures Explained.", "/instructor/questions", "5m"),
    mk("Reply to your comment", "Tom replied to your comment on Hooks Basics.", "/courses/react/lessons/3", "2h"),
    mk("New question on a lesson", "Jo asked about generics in Types in Depth.", "/instructor/questions", "1d", true),
  ],
  student: [
    mk("Refund approved", "Your refund for Intro to TypeScript was approved. Note: \"Sorry it wasn't for you.\"", "/courses/intro-typescript", "10m"),
    mk("Reply to your comment", "Maya replied to your comment on Closures Explained.", "/courses/js/lessons/7", "1h"),
    mk("Refund issued", "The money for Advanced SQL is on its way back to you.", "/courses/advanced-sql", "2d", true),
  ],
  teamAdmin: [
    mk("Seat claimed", "Dev Patel claimed a seat on React Patterns.", "/team", "4m"),
    mk("Refund request declined", "Your refund request for Node Basics was declined. Note: \"You've watched most of it.\"", "/courses/node-basics", "1d"),
    mk("Seat claimed", "Kim Ortiz claimed a seat on React Patterns.", "/team", "2d", true),
  ],
};

function feedFor(role: Role, isTeamAdmin: boolean) {
  return structuredClone(MOCK[role === "student" && isTeamAdmin ? "teamAdmin" : role]);
}

function Feed({ items, onOpen, onMarkAll }: { items: Item[]; onOpen: (i: Item) => void; onMarkAll: () => void }) {
  return (
    <div className="w-96 rounded-lg border bg-popover text-popover-foreground shadow-lg">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-sm font-semibold">Notifications</span>
        <button onClick={onMarkAll} className="text-xs text-primary hover:underline">Mark all as seen</button>
      </div>
      <ul className="max-h-96 divide-y overflow-y-auto">
        {items.map((i) => (
          <li key={i.id}>
            <button onClick={() => onOpen(i)} className={cn("flex w-full gap-3 px-4 py-3 text-left hover:bg-accent", !i.seen && "bg-primary/5")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i.seen ? "bg-transparent" : "bg-primary")} />
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-2">
                  <span className="text-sm font-medium">{i.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{i.age}</span>
                </span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{i.body}</span>
                <span className="mt-1 block text-xs text-muted-foreground/70">goes to {i.link}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BellButton({ unread, onClick }: { unread: number; onClick: () => void }) {
  return (
    <button onClick={onClick} title="Notifications" className="relative rounded-md border bg-background p-2 shadow-sm hover:bg-accent">
      <Bell className="size-4" />
      {unread > 0 && (
        <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] font-semibold leading-4 text-white">
          {unread}
        </span>
      )}
    </button>
  );
}

export function PrototypeNotifications({ role, isTeamAdmin, userName }: { role: Role; isTeamAdmin: boolean; userName: string }) {
  const [params, setParams] = useSearchParams();
  const variant = params.get("variant");
  const [items, setItems] = useState(() => feedFor(role, isTeamAdmin));
  const [open, setOpen] = useState(false);
  const [lastOpened, setLastOpened] = useState<string | null>(null);
  if (!variant) return null;

  const unread = items.filter((i) => !i.seen).length;
  const markAll = () => setItems((xs) => xs.map((x) => ({ ...x, seen: true })));
  const openItem = (i: Item) => {
    setItems((xs) => xs.map((x) => (x.id === i.id ? { ...x, seen: true } : x)));
    setLastOpened(i.link);
    setOpen(false);
  };
  const feed = <Feed items={items} onOpen={openItem} onMarkAll={markAll} />;
  const sorted = [...items].sort((a, b) => Number(a.seen) - Number(b.seen));
  const newest = sorted.find((i) => !i.seen);

  return (
    <>
      {/* A: bell top-right of the page, popover below it */}
      {variant === "a" && (
        <div className="fixed right-4 top-3 z-40 flex flex-col items-end gap-2">
          <BellButton unread={unread} onClick={() => setOpen((o) => !o)} />
          {open && feed}
        </div>
      )}

      {/* B: bell at the top edge of the sidebar, popover opens beside it */}
      {variant === "b" && (
        <div className="fixed left-[11.25rem] top-3 z-40 flex flex-col items-start gap-2">
          <BellButton unread={unread} onClick={() => setOpen((o) => !o)} />
          {open && feed}
        </div>
      )}

      {/* C: no bell dropdown; newest unread shown inline as a strip, expands to the whole feed */}
      {variant === "c" && (
        <div className="fixed left-56 right-0 top-0 z-40 border-b bg-background shadow-sm">
          <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-6 py-2 text-left text-sm hover:bg-accent">
            <Bell className="size-4" />
            <span className="rounded-full bg-destructive px-2 text-xs font-semibold text-white">{unread}</span>
            <span className="min-w-0 flex-1 truncate">
              {newest ? <><b>{newest.title}</b> <span className="text-muted-foreground">{newest.body}</span></> : <span className="text-muted-foreground">You're all caught up</span>}
            </span>
            {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
          {open && <div className="flex justify-center border-t p-3">{feed}</div>}
        </div>
      )}

      {/* Prototype controls: variant switcher + surfaced state */}
      <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border bg-background px-3 py-1.5 text-xs shadow-lg">
        <span className="mr-2 font-semibold">PROTOTYPE</span>
        {["a", "b", "c"].map((v) => (
          <button key={v} onClick={() => { setOpen(false); setParams({ variant: v }); }}
            className={cn("mx-0.5 rounded px-2 py-0.5", v === variant ? "bg-primary text-primary-foreground" : "hover:bg-accent")}>
            {v.toUpperCase()}
          </button>
        ))}
        <span className="ml-2 text-muted-foreground">
          {userName} ({role}{isTeamAdmin ? ", team admin" : ""}) · unread {unread}/{items.length}
          {lastOpened ? ` · last opened → ${lastOpened}` : ""}
        </span>
        <button onClick={() => setItems(feedFor(role, isTeamAdmin))} className="ml-2 underline">reset</button>
      </div>
    </>
  );
}
