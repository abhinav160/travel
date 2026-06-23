import Link from "next/link";
import { Compass, PlusCircle, AlertCircle } from "lucide-react";
import { getTrips } from "@/actions/trips";
import { getAllInterests } from "@/actions/profile";
import TripCard from "@/components/TripCard";
import SearchFilters from "@/components/SearchFilters";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function TripsBrowserPage({ searchParams }: PageProps) {
  // Await searchParams as required by Next.js 15/16 conventions
  const resolvedSearchParams = await searchParams;

  const destination = typeof resolvedSearchParams.destination === "string" ? resolvedSearchParams.destination : undefined;
  const tripType = typeof resolvedSearchParams.tripType === "string" ? resolvedSearchParams.tripType : undefined;
  const interestId = typeof resolvedSearchParams.interestId === "string" ? resolvedSearchParams.interestId : undefined;
  const budgetMax = typeof resolvedSearchParams.budgetMax === "string" ? parseFloat(resolvedSearchParams.budgetMax) : undefined;
  const startDate = typeof resolvedSearchParams.startDate === "string" ? resolvedSearchParams.startDate : undefined;

  // Execute database queries in parallel
  const [trips, interests] = await Promise.all([
    getTrips({
      destination,
      tripType,
      interestId,
      budgetMax,
      startDate,
    }),
    getAllInterests(),
  ]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Compass className="w-6 h-6 text-indigo-500" />
            Browse Trips
          </h1>
          <p className="text-sm text-slate-500">
            Search active itineraries and connect with compatible organizers.
          </p>
        </div>

        <Link
          href="/trips/create"
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-indigo-500/10 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Plan New Trip
        </Link>
      </div>

      {/* Filter Component */}
      <SearchFilters interests={interests as any} />

      {/* Trips Grid */}
      {trips.length === 0 ? (
        <div className="text-center p-16 bg-white/70 dark:bg-slate-900/40 border border-slate-205 dark:border-slate-800 rounded-2xl space-y-4">
          <AlertCircle className="w-12 h-12 text-slate-350 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-250">
            No Trips Match Your Query
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            We couldn't find any open trips matching your criteria. Try widening your budget search, clearing specific filters, or planning a trip to start your own group.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip as any} />
          ))}
        </div>
      )}
    </div>
  );
}
