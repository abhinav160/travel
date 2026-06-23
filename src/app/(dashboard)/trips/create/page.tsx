import { Compass } from "lucide-react";
import { getAllInterests } from "@/actions/profile";
import CreateTripForm from "@/components/CreateTripForm";

export const dynamic = "force-dynamic";

export default async function CreateTripPage() {
  const interests = await getAllInterests();

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Compass className="w-6 h-6 text-indigo-500" />
          Plan New Trip
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Create an itinerary, define budget ranges, and invite compatible buddies to join.
        </p>
      </div>

      <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-205 dark:border-slate-800 p-8 rounded-2xl shadow-sm">
        <CreateTripForm interests={interests as any} />
      </div>
    </div>
  );
}
