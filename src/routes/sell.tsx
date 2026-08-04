import { createFileRoute } from "@tanstack/react-router";
import { ListingForm } from "@/components/ListingForm";

export const Route = createFileRoute("/sell")({
  head: () => ({
    meta: [
      { title: "List a book — DU Book Nook" },
      {
        name: "description",
        content: "Post your used DU textbook or notes for sale or exchange in under a minute.",
      },
      { property: "og:title", content: "List a book — DU Book Nook" },
      {
        property: "og:description",
        content: "Post your used DU textbook or notes for sale or exchange in under a minute.",
      },
    ],
  }),
  component: () => <ListingForm mode="create" />,
});