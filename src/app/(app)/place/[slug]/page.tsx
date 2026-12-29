import { PlaceScreen } from "@/features/businesses/PlaceScreen";

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PlaceScreen slug={slug} />;
}
