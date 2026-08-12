import { BookImage } from "@/components/BookImage";
import { subjectCategory, CATEGORY_STYLES } from "@/lib/subject-colors";
import { cn } from "@/lib/utils";

export function BookCover({
  title,
  subject,
  imagePath,
  className,
  size = "card",
}: {
  title: string;
  subject: string;
  imagePath?: string | null;
  className?: string;
  size?: "card" | "detail";
}) {
  if (imagePath) {
    return <BookImage path={imagePath} alt={title} className={cn("h-full w-full", className)} />;
  }

  const category = subjectCategory(subject);
  const styles = CATEGORY_STYLES[category];

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center",
        styles.block,
        className,
      )}
      role="img"
      aria-label={`${title} — ${category}`}
    >
      <span className={cn("absolute left-0 top-0 h-full w-1.5", styles.spine)} aria-hidden />
      <span
        className={cn(
          "font-semibold leading-snug tracking-tight",
          styles.title,
          size === "detail" ? "text-xl sm:text-2xl" : "line-clamp-3 text-sm",
        )}
      >
        {title}
      </span>
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
          styles.label,
        )}
      >
        {category}
      </span>
    </div>
  );
}
