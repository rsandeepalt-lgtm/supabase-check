import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BookImage } from "@/components/BookImage";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/messages/")({
  head: () => ({
    meta: [
      { title: "Inbox — DU Book Nook" },
      { name: "description", content: "Your conversations with DU students about textbook listings." },
      { property: "og:title", content: "Inbox — DU Book Nook" },
      { property: "og:description", content: "Your conversations about textbook listings." },
    ],
  }),
  component: InboxPage,
});

function InboxPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data: conversations, isLoading } = useQuery({
    queryKey: ["conversations", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, book_id, buyer_id, seller_id, created_at, books(title, image_url, price, listing_type)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data ?? [];
      const otherIds = Array.from(
        new Set(rows.map((c) => (c.buyer_id === user!.id ? c.seller_id : c.buyer_id))),
      );
      const { data: profiles } = otherIds.length
        ? await supabase.from("profiles").select("id, full_name, avatar_url").in("id", otherIds)
        : { data: [] as { id: string; full_name: string | null; avatar_url: string | null }[] };
      const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
      return rows.map((c) => ({
        ...c,
        other: byId.get(c.buyer_id === user!.id ? c.seller_id : c.buyer_id) ?? null,
        role: c.buyer_id === user!.id ? "Buying" : "Selling",
      }));
    },
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">Messages</h1>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : !conversations?.length ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <MessageCircle className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            No conversations yet. Find a book you need and message the seller.
          </p>
          <Link to="/" className="mt-3 inline-block text-sm text-primary underline-offset-2 hover:underline">
            Browse listings
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link
                to="/messages/$conversationId"
                params={{ conversationId: c.id }}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-accent"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                  <BookImage path={c.books?.image_url ?? null} alt="" className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.books?.title ?? "Listing"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.role} · {c.other?.full_name ?? "DU student"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}