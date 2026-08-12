import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, PlusCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BookCard, type BookRow } from "@/components/BookCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONDITIONS, LISTING_TYPES, SEMESTERS } from "@/lib/constants";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DU Book Nook — Used textbooks for Delhi University students" },
      {
        name: "description",
        content:
          "Buy, sell and exchange used semester textbooks and notes with fellow Delhi University students. Browse by semester, subject and condition.",
      },
      { property: "og:title", content: "DU Book Nook — Used textbooks for DU students" },
      {
        property: "og:description",
        content:
          "Buy, sell and exchange used semester textbooks and notes with fellow Delhi University students.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const ANY = "any";

function HomePage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState(ANY);
  const [subject, setSubject] = useState(ANY);
  const [listingType, setListingType] = useState(ANY);
  const [condition, setCondition] = useState(ANY);
  const [showFilters, setShowFilters] = useState(false);

  const { data: books, isLoading } = useQuery({
    queryKey: ["books", "available"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("books")
        .select(
          "id, title, author, course_subject, semester, condition, price, listing_type, image_url, status",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as BookRow[];
    },
  });

  const subjectOptions = useMemo(
    () => Array.from(new Set((books ?? []).map((b) => b.course_subject))).sort(),
    [books],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (books ?? []).filter((b) => {
      if (semester !== ANY && b.semester !== semester) return false;
      if (subject !== ANY && b.course_subject !== subject) return false;
      if (listingType !== ANY && b.listing_type !== listingType) return false;
      if (condition !== ANY && b.condition !== condition) return false;
      if (!term) return true;
      return (
        b.title.toLowerCase().includes(term) ||
        b.course_subject.toLowerCase().includes(term) ||
        (b.author ?? "").toLowerCase().includes(term)
      );
    });
  }, [books, search, semester, subject, listingType, condition]);

  function resetFilters() {
    setSemester(ANY);
    setSubject(ANY);
    setListingType(ANY);
    setCondition(ANY);
    setSearch("");
  }

  return (
    <main className="flex-1">
      <section className="border-b border-border bg-accent/40">
        <div className="mx-auto max-w-6xl px-4 py-10 text-center sm:py-14">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Buy, sell and exchange used textbooks with fellow DU students
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Semester over? Pass your books on. Semester starting? Save money. No middlemen — just
            message the student directly and arrange the handoff on campus.
          </p>
          <div className="mt-6 flex justify-center">
            {user ? (
              <Button asChild size="lg">
                <Link to="/sell">
                  <PlusCircle className="mr-2 h-4 w-4" /> List a Book
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link to="/auth">Sign In to get started</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, course or subject"
              className="pl-9"
              aria-label="Search listings"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => setShowFilters((v) => !v)}
            className="lg:hidden"
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <aside
            className={`${showFilters ? "block" : "hidden"} shrink-0 space-y-4 rounded-xl border border-border bg-card p-4 lg:block lg:w-60`}
          >
            <h2 className="text-sm font-semibold">Filters</h2>
            <FilterSelect label="Semester" value={semester} onChange={setSemester} options={[...SEMESTERS]} />
            <FilterSelect label="Course / Subject" value={subject} onChange={setSubject} options={subjectOptions} />
            <FilterSelect label="Listing type" value={listingType} onChange={setListingType} options={[...LISTING_TYPES]} />
            <FilterSelect label="Condition" value={condition} onChange={setCondition} options={[...CONDITIONS]} />
            <Button variant="ghost" size="sm" className="w-full" onClick={resetFilters}>
              Clear all
            </Button>
          </aside>

          <section className="flex-1">
            <h2 className="mb-3 text-lg font-bold">Recent listings</h2>
            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-64 rounded-xl" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                No listings match your search yet. Be the first to list a book!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {filtered.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}