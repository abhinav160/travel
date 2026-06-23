import Link from "next/link";
import { MapPin, Calendar, Users, Wallet, Compass, UserCheck } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

interface TripCardProps {
  trip: {
    id: string;
    destination: string;
    country: string;
    startDate: Date | string;
    endDate: Date | string;
    budget: number;
    description: string;
    maxGroupSize: number;
    tripType: string;
    organizer: {
      username: string;
      isVerified: boolean;
      profile?: {
        fullName: string;
        profilePicture: string | null;
      } | null;
    };
    members: { userId: string }[];
  };
}

export default function TripCard({ trip }: TripCardProps) {
  const currentMembersCount = trip.members.length;
  const slotsLeft = trip.maxGroupSize - currentMembersCount;
  const organizerName = trip.organizer.profile?.fullName || trip.organizer.username;
  const organizerPic = trip.organizer.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${organizerName}`;

  // Trip Type Styles mapping for badge colors
  const badgeColors: { [key: string]: string } = {
    Solo: "bg-teal-500/10 text-teal-400 border-teal-500/20",
    Backpacking: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    Adventure: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    Luxury: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    Weekend: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    Family: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  };

  const typeColor = badgeColors[trip.tripType] || badgeColors["Backpacking"];

  return (
    <div className="group relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md overflow-hidden hover:shadow-xl dark:hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
      
      {/* Background radial glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none group-hover:scale-150 transition-transform duration-500"></div>

      <div className="p-6 flex-grow">
        {/* Header: Organizer & Type */}
        <div className="flex items-center justify-between mb-4">
          <Link href={`/profile/${trip.organizer.username}`} className="flex items-center gap-3 group/org">
            <img
              src={organizerPic}
              alt={organizerName}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-800"
            />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 group-hover/org:text-indigo-500 dark:group-hover/org:text-indigo-400 transition-colors flex items-center gap-1">
                {organizerName}
                {trip.organizer.isVerified && (
                  <span className="inline-flex items-center justify-center bg-indigo-500 text-white rounded-full p-0.5 text-[8px] w-3.5 h-3.5" title="Verified User">
                    ✓
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Host</p>
            </div>
          </Link>
          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${typeColor}`}>
            {trip.tripType}
          </span>
        </div>

        {/* Destination & Location */}
        <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1 mb-2">
          {trip.destination}
        </h3>
        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
          <MapPin className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
          {trip.country}
        </p>

        {/* Date & Budget Info */}
        <div className="grid grid-cols-2 gap-4 mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Dates</p>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                {formatDate(trip.startDate)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Est. Budget</p>
              <p className="text-xs font-bold text-slate-900 dark:text-emerald-400">
                {formatCurrency(trip.budget)}
              </p>
            </div>
          </div>
        </div>

        {/* Description Preview */}
        <p className="text-sm text-slate-600 dark:text-slate-355 line-clamp-3 mb-4 leading-relaxed">
          {trip.description}
        </p>
      </div>

      {/* Footer: Group Size slots & Join details */}
      <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
        <div className="flex items-center justify-between mb-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5 font-medium">
            <Users className="w-4 h-4 text-slate-400" />
            {currentMembersCount} / {trip.maxGroupSize} joined
          </span>
          <span className="font-semibold text-indigo-500 dark:text-indigo-400">
            {slotsLeft > 0 ? `${slotsLeft} slots remaining` : "Trip Full"}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              slotsLeft === 0 ? "bg-red-500" : slotsLeft <= 2 ? "bg-amber-500" : "bg-indigo-500"
            }`}
            style={{ width: `${(currentMembersCount / trip.maxGroupSize) * 100}%` }}
          ></div>
        </div>

        <Link
          href={`/trips/${trip.id}`}
          className="w-full flex items-center justify-center gap-2 py-2 px-4 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          View Group details
        </Link>
      </div>
    </div>
  );
}
