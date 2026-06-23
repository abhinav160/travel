"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal, RefreshCw } from "lucide-react";

interface SearchFiltersProps {
  interests: { id: string; name: string }[];
}

export default function SearchFilters({ interests }: SearchFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local state initialized from URL
  const [destination, setDestination] = useState(searchParams.get("destination") || "");
  const [tripType, setTripType] = useState(searchParams.get("tripType") || "All");
  const [interestId, setInterestId] = useState(searchParams.get("interestId") || "All");
  const [budgetMax, setBudgetMax] = useState(searchParams.get("budgetMax") || "");
  const [startDate, setStartDate] = useState(searchParams.get("startDate") || "");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (destination) params.set("destination", destination);
    if (tripType !== "All") params.set("tripType", tripType);
    if (interestId !== "All") params.set("interestId", interestId);
    if (budgetMax) params.set("budgetMax", budgetMax);
    if (startDate) params.set("startDate", startDate);

    startTransition(() => {
      router.push(`/trips?${params.toString()}`);
    });
  };

  const handleClear = () => {
    setDestination("");
    setTripType("All");
    setInterestId("All");
    setBudgetMax("");
    setStartDate("");
    startTransition(() => {
      router.push("/trips");
    });
  };

  return (
    <div className="w-full bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-8">
      <form onSubmit={handleSearch}>
        {/* Core search row */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch">
          <div className="flex-grow relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search destinations, countries..."
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                showAdvanced 
                  ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50" 
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Search"}
            </button>

            {(destination || tripType !== "All" || interestId !== "All" || budgetMax || startDate) && (
              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-3 text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-red-500/5 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Advanced Filters Drawer */}
        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-150 dark:border-slate-800/80 animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Trip Type Select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Trip Type</label>
              <select
                value={tripType}
                onChange={(e) => setTripType(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="All">All Types</option>
                <option value="Solo">Solo</option>
                <option value="Backpacking">Backpacking</option>
                <option value="Adventure">Adventure</option>
                <option value="Luxury">Luxury</option>
                <option value="Weekend">Weekend</option>
                <option value="Family">Family</option>
              </select>
            </div>

            {/* Interest Select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Interest / Tag</label>
              <select
                value={interestId}
                onChange={(e) => setInterestId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="All">All Interests</option>
                {interests.map((interest) => (
                  <option key={interest.id} value={interest.id}>
                    {interest.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Max Budget input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Max Budget (₹)</label>
              <input
                type="number"
                placeholder="E.g. 20000"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Start Date picker */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Travels After Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
