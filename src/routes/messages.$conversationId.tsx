import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BookImage } from "@/components/BookImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/messages/$conversationId")({
  head: () => ({
    meta: [
      { title: "Chat — DU Book Nook" },
      { name: "description", content: "Chat with a DU student to arrange your textbook handoff." },
      { property: "og:title", content: "Chat — DU Book Nook" },
      { property: "og:description", content: "Chat with a DU student to arrange your textbook handoff." },
    ],
  }),
  component: ChatPage,
});

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

function ChatPage() {
  const { conversationId } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data: conversation } = useQuery({
    queryKey: ["conversation", conversationId],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, book_id, buyer_id, seller_id, books(title, image_url, price, listing_type)")
        .eq("id", conversationId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: other } = useQuery({
    queryKey: ["profile", conversation?.id, "other"],
    enabled: !!conversation && !!user,
    queryFn: async () => {
      const otherId = conversation!.buyer_id === user!.id ? conversation!.seller_id : conversation!.buyer_id;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, college_year")
        .eq("id", otherId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: messages } = useQuery({
    queryKey: ["messages", conversationId],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, content, created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Message[];
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          queryClient.setQueryData<Message[]>(["messages", conversationId], (prev) => {
            const next = payload.new as Message;
            if (prev?.some((m) => m.id === next.id)) return prev;
            return [...(prev ?? []), next];
          });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, user, queryClient]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content || !user) return;
    setSending(true);
    const { error } = await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: user.id, content: content.slice(0, 2000) });
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setText("");
    queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-4">
      <div className="flex items-center gap-3 border-b border-border pb-3">
        <Button asChild variant="ghost" size="icon">
          <Link to="/messages">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        {conversation?.book_id && (
          <Link
            to="/book/$bookId"
            params={{ bookId: conversation.book_id }}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md">
              <BookImage path={conversation.books?.image_url ?? null} alt="" className="h-full w-full" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{conversation.books?.title}</p>
              <p className="text-xs text-muted-foreground">
                {other?.full_name ?? "DU student"} ·{" "}
                {conversation.books
                  ? formatPrice(conversation.books.price, conversation.books.listing_type)
                  : ""}
              </p>
            </div>
          </Link>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto py-4">
        {!messages?.length ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Say hi and arrange where to meet on campus.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === user?.id;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-3 py-2 text-sm",
                    mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  <span className={cn("mt-1 block text-[10px]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                    {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form className="flex gap-2 border-t border-border pt-3" onSubmit={send}>
        <Input
          value={text}
          maxLength={2000}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          aria-label="Message"
        />
        <Button type="submit" size="icon" disabled={sending || !text.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </main>
  );
}