import { Link } from "@tanstack/react-router";
import { BookCover } from "@/components/BookCover";
import { Badge } from "@/components/ui/badge";
import { CONDITION_STYLES, formatPrice } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type BookRow = {
  id: string;
  title: string;
  author: string | null;
  course_subject: string;
  semester: string;
  condition: string;
  price: number | null;
  listing_type: string;
  image_url: string | null;
  status: string;
};

export function BookCard({ book }: { book: BookRow }) {
  return (
    <Link
      to="/book/$bookId"
      params={{ bookId: book.id }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <BookCover
          title={book.title}
          subject={book.course_subject}
          imagePath={book.image_url}
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        />
        {book.status === "Sold" && (
          <div className="absolute inset-0 flex items-center justify-center bg-foreground/60">
            <span className="rounded-md bg-background px-3 py-1 text-sm font-semibold">Sold</span>
          </div>
        )}
        <Badge
          className={cn("absolute left-2 top-2 border", CONDITION_STYLES[book.condition])}
          variant="outline"
        >
          {book.condition}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{book.title}</h3>
        <p className="text-xs text-muted-foreground">
          {book.course_subject} · {book.semester}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-base font-bold text-primary">
            {formatPrice(book.price, book.listing_type)}
          </span>
          <Badge variant="secondary" className="text-[10px]">
            {book.listing_type}
          </Badge>
        </div>
      </div>
    </Link>
  );
}