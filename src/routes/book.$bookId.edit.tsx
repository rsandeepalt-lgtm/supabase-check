import { createFileRoute } from "@tanstack/react-router";
import { ListingForm } from "@/components/ListingForm";

export const Route = createFileRoute("/book/$bookId/edit")({
  head: () => ({
    meta: [
      { title: "Edit listing — DU Book Nook" },
      { name: "description", content: "Update the details, price or status of your DU Book Nook listing." },
      { property: "og:title", content: "Edit listing — DU Book Nook" },
      { property: "og:description", content: "Update the details, price or status of your listing." },
    ],
  }),
  component: EditListingPage,
});

function EditListingPage() {
  const { bookId } = Route.useParams();
  return <ListingForm mode="edit" bookId={bookId} />;
}