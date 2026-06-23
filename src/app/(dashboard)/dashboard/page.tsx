import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass, Users, Sparkles, AlertCircle, Calendar, PlusCircle, CreditCard, ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { getMatchSuggestions } from "@/actions/profile";
import prisma from "@/lib/db";
import { getTripBalances } from "@/actions/expenses";
import { formatDate, formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  // 1. Fetch user's trips (organized + joined accepted)
  const myTripMemberships = await prisma.tripMember.findMany({
    where: {
      userId: currentUser.id,
      status: "ACCEPTED",
      trip: {
        status: "OPEN",
      }
    },
    include: {
      trip: {
        include: {
          organizer: {
            select: {
              username: true,
              profile: { select: { fullName: true, profilePicture: true } },
            },
          },
          members: {
            where: { status: "ACCEPTED" },
          },
        },
      },
    },
  });

  const trips = myTripMemberships.map((m) => m.trip).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const upcomingTrips = trips.filter((t) => new Date(t.startDate) > new Date());
  
  // 2. Fetch matches suggestions (Top 3 for dashboard)
  const matchSuggestions = await getMatchSuggestions();
  const topMatches = matchSuggestions.slice(0, 3);

  // 3. Calculate expense summaries across all user's trips
  let totalOwedToMe = 0;
  let totalIOwe = 0;

  for (const membership of myTripMemberships) {
    const balances = await getTripBalances(membership.tripId);
    balances.forEach((debt) => {
      if (debt.fromId === currentUser.id) {
        totalIOwe += debt.amount;
      } else if (debt.toId === currentUser.id) {
        totalOwedToMe += debt.amount;
      }
    });
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 1. Header Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Hello, {currentUser.profile?.fullName || currentUser.username}!
          </h1>
          <p className="text-sm text-slate-500">
            Welcome to your travel command center. Let's see what's happening.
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

      {/* 2. Analytics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Next Trip Card */}
        <div className="p-6 rounded-2xl border border-slate-205 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md space-y-3">
          <div className="p-3 bg-indigo-500/10 rounded-xl w-fit text-indigo-500 dark:text-indigo-400 border border-indigo-500/15">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Upcoming Trips</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {upcomingTrips.length}
            </p>
          </div>
        </div>

        {/* Total Owed To Me Card */}
        <div className="p-6 rounded-2xl border border-slate-205 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md space-y-3">
          <div className="p-3 bg-emerald-500/10 rounded-xl w-fit text-emerald-500 border border-emerald-500/15">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Owed to You</p>
            <p className="text-2xl font-extrabold text-emerald-500 mt-1">
              {formatCurrency(totalOwedToMe)}
            </p>
          </div>
        </div>

        {/* Total I Owe Card */}
        <div className="p-6 rounded-2xl border border-slate-205 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md space-y-3">
          <div className="p-3 bg-red-500/10 rounded-xl w-fit text-red-500 border border-red-500/15">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">You Owe</p>
            <p className="text-2xl font-extrabold text-red-500 mt-1">
              {formatCurrency(totalIOwe)}
            </p>
          </div>
        </div>

        {/* Match Suggestions Count Card */}
        <div className="p-6 rounded-2xl border border-slate-205 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md space-y-3">
          <div className="p-3 bg-amber-500/10 rounded-xl w-fit text-amber-500 border border-amber-500/15">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Compatible Buddies</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {matchSuggestions.length} Match{matchSuggestions.length !== 1 ? "es" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Split content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Trips */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-500" />
              My Travel Groups
            </h2>
            <Link
              href="/trips"
              className="text-xs font-bold text-indigo-500 hover:text-indigo-400 flex items-center gap-1 cursor-pointer"
            >
              Browse all open trips
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-4">
            {trips.length === 0 ? (
              <div className="text-center p-8 bg-white/70 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-300">No trips joined yet.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Browse trips created by others or plan a new one yourself to get started!
                </p>
                <Link
                  href="/trips"
                  className="inline-block mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Find Travel Buddies
                </Link>
              </div>
            ) : (
              trips.map((trip) => {
                const orgName = trip.organizer.profile?.fullName || trip.organizer.username;
                const orgPic = trip.organizer.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${orgName}`;
                
                return (
                  <div
                    key={trip.id}
                    className="p-5 border border-slate-205 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-shadow"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {trip.destination}
                        </h3>
                        <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/15">
                          {trip.tripType}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {trip.members.length} / {trip.maxGroupSize} joined
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-1 text-xs">
                        <span className="text-slate-400">Organized by</span>
                        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-350">
                          <img src={orgPic} className="w-4 h-4 rounded-full" />
                          {orgName}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/trips/${trip.id}`}
                      className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer w-full md:w-auto text-center"
                    >
                      View Group log
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 1 Column: Suggestions */}
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
            Top Recommendations
          </h2>

          <div className="space-y-4">
            {topMatches.length === 0 ? (
              <div className="text-center p-6 bg-white/70 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Add more travel interests to your profile to help our matching engine search compatible partners.
                </p>
                <Link
                  href={`/profile/${currentUser.username}`}
                  className="inline-block mt-3 px-3 py-1.5 border border-indigo-500/20 text-indigo-500 text-xs font-semibold rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20"
                >
                  Edit Profile Interests
                </Link>
              </div>
            ) : (
              topMatches.map((match) => {
                const avatar = match.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${match.fullName}`;
                return (
                  <div
                    key={match.userId}
                    className="p-5 border border-slate-205 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 rounded-2xl space-y-4 hover:shadow-md transition-shadow relative overflow-hidden"
                  >
                    {/* Compatibility Badge top right */}
                    <div className="absolute top-4 right-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">
                      {match.score}% Match
                    </div>

                    <div className="flex gap-3">
                      <img
                        src={avatar}
                        alt={match.fullName}
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                      />
                      <div className="min-w-0 pr-16">
                        <Link href={`/profile/${match.username}`} className="text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-500 transition-colors flex items-center gap-1">
                          {match.fullName}
                          {match.isVerified && (
                            <span className="inline-flex items-center justify-center bg-indigo-500 text-white rounded-full w-3.5 h-3.5 text-[8px]">
                              ✓
                            </span>
                          )}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-450">
                          {match.city ? `${match.city}, ` : ""}{match.country}
                        </p>
                        <span className="inline-block mt-1.5 px-2 py-0.5 text-[9px] font-bold rounded-full bg-slate-100 dark:bg-slate-800 border dark:border-slate-750 text-slate-500 dark:text-slate-400">
                          {match.travelStyle}
                        </span>
                      </div>
                    </div>

                    {/* Explanatory bullet point preview */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border dark:border-slate-800/80">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Reason Breakdown</p>
                      <p className="text-xs text-slate-550 dark:text-slate-400 leading-snug line-clamp-2">
                        {match.reasons[0]}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/profile/${match.username}`}
                        className="flex-grow py-2 px-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-850 dark:text-slate-200 text-xs font-bold rounded-xl text-center cursor-pointer"
                      >
                        Profile Details
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
