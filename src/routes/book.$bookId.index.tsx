import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, MessageCircle, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BookCover } from "@/components/BookCover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CONDITION_STYLES, formatPrice } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/book/$bookId/")({
  head: () => ({
    meta: [
      { title: "Book listing — DU Book Nook" },
      { name: "description", content: "View details of a used textbook listed by a Delhi University student." },
      { property: "og:title", content: "Book listing — DU Book Nook" },
      { property: "og:description", content: "View details of a used textbook listed by a DU student." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookDetailPage,
});

function BookDetailPage() {
  const { bookId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: book, isLoading } = useQuery({
    queryKey: ["book", bookId],
    queryFn: async () => {
      const { data, error } = await supabase.from("books").select("*").eq("id", bookId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: seller } = useQuery({
    queryKey: ["profile", book?.seller_id],
    enabled: !!book?.seller_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, college_year")
        .eq("id", book!.seller_id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  async function messageSeller() {
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    if (!book) return;
    const { data: existing, error: findError } = await supabase
      .from("conversations")
      .select("id")
      .eq("book_id", book.id)
      .eq("buyer_id", user.id)
      .maybeSingle();
    if (findError) {
      toast.error(findError.message);
      return;
    }
    if (existing) {
      navigate({ to: "/messages/$conversationId", params: { conversationId: existing.id } });
      return;
    }
    const { data, error } = await supabase
      .from("conversations")
      .insert({ book_id: book.id, buyer_id: user.id, seller_id: book.seller_id })
      .select("id")
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate({ to: "/messages/$conversationId", params: { conversationId: data.id } });
  }

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Skeleton className="h-96 w-full rounded-xl" />
      </main>
    );
  }

  if (!book) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 text-center">
        <h1 className="text-xl font-bold">Listing not found</h1>
        <Button asChild variant="link">
          <Link to="/">Back to listings</Link>
        </Button>
      </main>
    );
  }

  const isOwner = user?.id === book.seller_id;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to listings
        </Link>
      </Button>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="aspect-[4/3] w-full">
            <BookCover
              title={book.title}
              subject={book.course_subject}
              imagePath={book.image_url}
              size="detail"
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={cn("border", CONDITION_STYLES[book.condition])}>
              {book.condition}
            </Badge>
            <Badge variant="secondary">{book.listing_type}</Badge>
            {book.status === "Sold" && <Badge variant="destructive">Sold</Badge>}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">{book.title}</h1>
          {book.author && <p className="text-sm text-muted-foreground">by {book.author}</p>}

          <p className="mt-4 text-3xl font-bold text-primary">
            {formatPrice(book.price, book.listing_type)}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <Detail label="Course / Subject" value={book.course_subject} />
            <Detail label="Semester" value={book.semester} />
            <Detail label="Seller" value={seller?.full_name ?? "DU student"} />
            <Detail label="Year" value={seller?.college_year ?? "—"} />
          </dl>

          {book.description && (
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {book.description}
            </p>
          )}

          <div className="mt-6 flex gap-3">
            {isOwner ? (
              <Button asChild className="flex-1">
                <Link to="/book/$bookId/edit" params={{ bookId: book.id }}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit listing
                </Link>
              </Button>
            ) : (
              <Button className="flex-1" onClick={messageSeller} disabled={book.status === "Sold"}>
                <MessageCircle className="mr-2 h-4 w-4" />
                {book.status === "Sold" ? "No longer available" : "Message Seller"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}