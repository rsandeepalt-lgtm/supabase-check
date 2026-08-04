import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BookImage } from "@/components/BookImage";
import { CONDITIONS, LISTING_TYPES, SEMESTERS, SUBJECTS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z.object({
  title: z.string().trim().min(2, "Title is required").max(150),
  author: z.string().trim().max(120).optional(),
  course_subject: z.string().min(1, "Pick a course/subject"),
  semester: z.string().min(1, "Pick a semester"),
  condition: z.string().min(1, "Pick a condition"),
  listing_type: z.string().min(1, "Pick a listing type"),
  description: z.string().trim().max(1000).optional(),
});

export function ListingForm({ mode, bookId }: { mode: "create" | "edit"; bookId?: string }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [subject, setSubject] = useState("");
  const [semester, setSemester] = useState("");
  const [condition, setCondition] = useState("");
  const [listingType, setListingType] = useState("Sell");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Available");
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data: existing } = useQuery({
    queryKey: ["book", bookId],
    enabled: mode === "edit" && !!bookId,
    queryFn: async () => {
      const { data, error } = await supabase.from("books").select("*").eq("id", bookId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!existing) return;
    setTitle(existing.title ?? "");
    setAuthor(existing.author ?? "");
    setSubject(existing.course_subject ?? "");
    setSemester(existing.semester ?? "");
    setCondition(existing.condition ?? "");
    setListingType(existing.listing_type ?? "Sell");
    setPrice(existing.price === null || existing.price === undefined ? "" : String(existing.price));
    setDescription(existing.description ?? "");
    setStatus(existing.status ?? "Available");
    setImagePath(existing.image_url ?? null);
  }, [existing]);

  async function uploadImage(userId: string) {
    if (!file) return imagePath;
    if (file.size > 5 * 1024 * 1024) throw new Error("Image must be under 5MB");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("book-images").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;
    return path;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const parsed = schema.safeParse({
      title,
      author,
      course_subject: subject,
      semester,
      condition,
      listing_type: listingType,
      description,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message);
      return;
    }
    const numericPrice = listingType === "Exchange" || price === "" ? null : Number(price);
    if (numericPrice !== null && (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 100000)) {
      toast.error("Enter a valid price");
      return;
    }

    setSaving(true);
    try {
      const path = await uploadImage(user.id);
      const payload = {
        title: parsed.data.title,
        author: parsed.data.author || null,
        course_subject: parsed.data.course_subject,
        semester: parsed.data.semester,
        condition: parsed.data.condition,
        listing_type: parsed.data.listing_type,
        price: numericPrice,
        description: parsed.data.description || null,
        image_url: path,
        status,
      };

      if (mode === "edit" && bookId) {
        const { error } = await supabase.from("books").update(payload).eq("id", bookId);
        if (error) throw error;
        toast.success("Listing updated");
      } else {
        const { data, error } = await supabase
          .from("books")
          .insert({ ...payload, seller_id: user.id })
          .select("id")
          .single();
        if (error) throw error;
        toast.success("Listing posted");
        await queryClient.invalidateQueries();
        navigate({ to: "/book/$bookId", params: { bookId: data.id } });
        return;
      }
      await queryClient.invalidateQueries();
      navigate({ to: "/book/$bookId", params: { bookId: bookId! } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>{mode === "edit" ? "Edit listing" : "List a book"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="title">Book / notes title</Label>
              <Input id="title" value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="author">Author (optional)</Label>
              <Input id="author" value={author} maxLength={120} onChange={(e) => setAuthor(e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <PickField label="Course / Subject" value={subject} onChange={setSubject} options={[...SUBJECTS]} />
              <PickField label="Semester" value={semester} onChange={setSemester} options={[...SEMESTERS]} />
              <PickField label="Condition" value={condition} onChange={setCondition} options={[...CONDITIONS]} />
              <PickField label="Listing type" value={listingType} onChange={setListingType} options={[...LISTING_TYPES]} />
            </div>

            {listingType === "Sell" && (
              <div className="space-y-1.5">
                <Label htmlFor="price">Price (₹)</Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  max={100000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="250"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                maxLength={1000}
                rows={4}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Markings, missing pages, which college/course it was used for, preferred handoff spot…"
              />
            </div>

            {mode === "edit" && (
              <PickField label="Status" value={status} onChange={setStatus} options={["Available", "Sold"]} />
            )}

            <div className="space-y-2">
              <Label htmlFor="image">Photo</Label>
              <div className="flex items-center gap-4">
                <div className="h-24 w-24 overflow-hidden rounded-lg border border-border">
                  {file ? (
                    <img src={URL.createObjectURL(file)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <BookImage path={imagePath} alt="" className="h-full w-full" />
                  )}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-accent">
                  <Upload className="h-4 w-4" />
                  Choose image
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "edit" ? "Save changes" : "Post listing"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

function PickField({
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
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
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