import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { getTripDetails } from "@/actions/trips";
import TripGroupDashboard from "@/components/TripGroupDashboard";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TripDetailsPage({ params }: PageProps) {
  // Await the parameters dynamically (Next.js 15/16 conventions)
  const { id } = await params;
  
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  const trip = await getTripDetails(id);
  if (!trip) {
    notFound();
  }

  return (
    <TripGroupDashboard
      trip={trip}
      currentUserId={currentUser.id}
    />
  );
}
