import Link from "next/link";
import { Compass, Users, MessageSquare, Wallet, ShieldCheck, Star, ArrowRight, CheckCircle2 } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import DarkModeToggle from "@/components/DarkModeToggle";

export default async function LandingPage() {
  const currentUser = await getCurrentUser();

  const features = [
    {
      icon: <Users className="w-6 h-6 text-indigo-500" />,
      title: "Smart Partner Matching",
      desc: "Our compatibility scoring engine evaluates travel styles, budget ranges, interests, and dates to find your perfect travel companion.",
    },
    {
      icon: <MessageSquare className="w-6 h-6 text-indigo-500" />,
      title: "Real-Time Group Chats",
      desc: "Coordinate and plan itineraries directly on the platform with built-in instant messaging and notification hubs.",
    },
    {
      icon: <Wallet className="w-6 h-6 text-indigo-500" />,
      title: "Expense Splitting Log",
      desc: "Add hotel bookings, transport receipts, or restaurant tabs, split them equally, and track simplified group balances.",
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-indigo-500" />,
      title: "Trusted Verification & Safety",
      desc: "Profile verification badges, user-blocking capability, and instant spam-reporting tools keep your travel groups safe.",
    },
  ];

  const steps = [
    {
      num: "01",
      title: "Create Your Profile",
      desc: "Select your budget preference, travel styles, and tags like Trekking, Camping, or Luxury Travel.",
    },
    {
      num: "02",
      title: "Plan or Search Trips",
      desc: "List your planned itinerary or search through open groups using advanced destination and budget filters.",
    },
    {
      num: "03",
      title: "Verify Compatibility",
      desc: "Review match percentage breakdowns and read testimonials left by previous travel partners.",
    },
    {
      num: "04",
      title: "Explore the World Together",
      desc: "Coordinate in shared group logs, keep tabs on expenses, and start your next unforgettable adventure.",
    },
  ];

  const popularDestinations = [
    {
      name: "Manali & Kasol",
      country: "India",
      image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=400&auto=format&fit=crop",
      tag: "Adventure"
    },
    {
      name: "Kyoto Heritage",
      country: "Japan",
      image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=400&auto=format&fit=crop",
      tag: "Cultural"
    },
    {
      name: "Santorini Coast",
      country: "Greece",
      image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=400&auto=format&fit=crop",
      tag: "Luxury"
    },
  ];

  const testimonials = [
    {
      quote: "Found Rohan here and we ended up doing a 10-day road trip across Spiti Valley. The matching score was 88% and it was spot on - we shared the same budget constraints and photography interests!",
      author: "Priya Patel",
      role: "Solo Traveler",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop"
    },
    {
      quote: "The expense splitting is a game changer. We split homestays, fuels, and food across 4 people. No awkward spreadsheets, just clean settlement checks at the end of the trip.",
      author: "Rohan Sharma",
      role: "Backpacker",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop"
    }
  ];

  const faqs = [
    {
      q: "How does the travel compatibility matching score work?",
      a: "Our algorithm compares your travel styles (e.g. Backpacking vs Luxury), budget tiers, location, and your selection from 10+ core interest tags (Trekking, Camping, Photography, etc.) to give a compatibility score between 0% and 100% along with a detailed reason breakdown."
    },
    {
      q: "Can I manage expenses inside my travel group?",
      a: "Yes! Every trip has a dedicated travel group dashboard. Any accepted member can log an expense, choose who to split it with, and the system dynamically simplifies the balances showing exactly who owes whom."
    },
    {
      q: "Is the platform safe to use?",
      a: "Safety is our priority. We support profile verification badges granted by admins, report/flag utilities for suspicious behaviour, spam filters, and user blocking to prevent spam or unwanted interactions."
    }
  ];

  return (
    <div className="flex-grow bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      {/* 1. Sticky Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-900/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-black text-xl text-slate-900 dark:text-white tracking-tight">
            <Compass className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-pulse" />
            <span>TravelBuddy</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">How It Works</a>
            <a href="#destinations" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Destinations</a>
            <a href="#faq" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-4">
            <DarkModeToggle />
            {currentUser ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-sm shadow-indigo-500/10 cursor-pointer"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-block text-sm font-semibold text-slate-700 dark:text-slate-350 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-sm shadow-indigo-500/10 cursor-pointer"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-32 md:pb-36 bg-gradient-to-b from-indigo-500/5 via-transparent to-transparent">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/10 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-6">
            <Star className="w-3.5 h-3.5 fill-current" />
            Discover Compatible Globetrotters
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-none mb-6">
            Find Your Next Perfect <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-400 bg-clip-text text-transparent">Travel Buddy</span>
          </h1>

          <p className="text-lg text-slate-650 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed mb-10">
            Stop traveling solo or coordinating with friends who cancel. Connect with verified companions sharing your destination, overlapping dates, budget limits, and travel style.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {currentUser ? (
              <Link
                href="/dashboard"
                className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 group"
              >
                Go to Dashboard
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 group"
                >
                  Create Free Account
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto px-8 py-3.5 border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-250 font-bold rounded-xl transition-all cursor-pointer"
                >
                  Explore Open Trips
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 3. Features Grid */}
      <section id="features" className="py-24 border-t border-slate-200/60 dark:border-slate-900/60 bg-white/20 dark:bg-slate-950/20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              Everything You Need to Plan Trips Together
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              Skip the coordination hassle. TravelBuddy finder provides secure profiles, algorithmic matching, instant group discussion logs, and structured expense splitters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((feat, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-900 bg-white dark:bg-slate-900/50 flex gap-4">
                <div className="p-3 bg-indigo-500/10 rounded-xl h-fit border border-indigo-500/15">
                  {feat.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works Timeline */}
      <section id="how-it-works" className="py-24 border-t border-slate-200/60 dark:border-slate-900/60">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              How It Works
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              Set up your preferences and hit the road in four simple steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, idx) => (
              <div key={idx} className="relative p-6 rounded-2xl border border-slate-200/80 dark:border-slate-900 bg-white/40 dark:bg-slate-900/20 backdrop-blur-md overflow-hidden">
                <div className="text-4xl font-extrabold text-indigo-500/20 dark:text-indigo-400/10 mb-4">{step.num}</div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">{step.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Popular Destinations */}
      <section id="destinations" className="py-24 border-t border-slate-200/60 dark:border-slate-900/60 bg-white/20 dark:bg-slate-950/20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              Popular Open Destinations
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              Explore open group trips created by hosts looking for travel partners right now.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {popularDestinations.map((dest, idx) => (
              <div key={idx} className="group relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-900 bg-white dark:bg-slate-900 shadow-md">
                <div className="h-48 overflow-hidden">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{dest.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{dest.country}</p>
                  </div>
                  <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 rounded-full border border-indigo-500/20">
                    {dest.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Testimonials */}
      <section className="py-24 border-t border-slate-200/60 dark:border-slate-900/60">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              Loved by Adventurers
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              Read how our travel buddies teamed up and successfully executed their trip budgets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((t, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/40 flex flex-col justify-between">
                <p className="text-sm italic text-slate-650 dark:text-slate-350 leading-relaxed mb-6">
                  "{t.quote}"
                </p>
                <div className="flex items-center gap-3">
                  <img
                    src={t.avatar}
                    alt={t.author}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.author}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-450">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section id="faq" className="py-24 border-t border-slate-200/60 dark:border-slate-900/60 bg-white/20 dark:bg-slate-950/20">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-center mb-12">
            Frequently Asked Questions
          </h2>

          <div className="space-y-6">
            {faqs.map((faq, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  {faq.q}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-900/80 py-12 bg-white dark:bg-slate-950 transition-colors">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 font-black text-lg text-slate-900 dark:text-white">
            <Compass className="w-5 h-5 text-indigo-500" />
            <span>TravelBuddy</span>
          </div>

          <p className="text-xs text-slate-450 text-center">
            &copy; 2026 Travel Buddy Finder Inc. Build production-ready dashboards and join groups. All rights reserved.
          </p>

          <div className="flex gap-4 text-xs font-semibold text-slate-500">
            <Link href="/login" className="hover:underline">Login</Link>
            <Link href="/register" className="hover:underline">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
