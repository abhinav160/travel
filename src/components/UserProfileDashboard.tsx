"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  MapPin,
  Compass,
  Wallet,
  Sparkles,
  ShieldCheck,
  MessageSquare,
  ShieldAlert,
  Star,
  Check,
  Loader2,
  Lock,
  Edit2,
  Calendar,
} from "lucide-react";
import { updateProfile, blockUser, reportUser } from "@/actions/profile";
import { getOrCreateConversation } from "@/actions/messages";
import { leaveReview } from "@/actions/reviews";
import { formatCurrency, formatDate } from "@/lib/utils";

interface UserProfileDashboardProps {
  profileData: any; // the target user profile from DB
  currentUser: {
    id: string;
    username: string;
    role: string;
  };
  allInterests: { id: string; name: string }[];
  compatibility?: {
    score: number;
    reasons: string[];
  } | null;
}

export default function UserProfileDashboard({
  profileData,
  currentUser,
  allInterests,
  compatibility,
}: UserProfileDashboardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isOwnProfile = profileData.id === currentUser.id;
  
  // Edit Profile Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(profileData.profile?.fullName || "");
  const [bio, setBio] = useState(profileData.profile?.bio || "");
  const [age, setAge] = useState(profileData.profile?.age?.toString() || "");
  const [gender, setGender] = useState(profileData.profile?.gender || "Male");
  const [country, setCountry] = useState(profileData.profile?.country || "");
  const [city, setCity] = useState(profileData.profile?.city || "");
  const [travelStyle, setTravelStyle] = useState(profileData.profile?.travelStyle || "Backpacking");
  const [budgetRange, setBudgetRange] = useState(profileData.profile?.budgetRange || "Medium");
  const [profilePicture, setProfilePicture] = useState(profileData.profile?.profilePicture || "");
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    profileData.interests?.map((i: any) => i.interestId) || []
  );

  // Leave Review State
  const [rating, setRating] = useState(5);
  const [reviewContent, setReviewContent] = useState("");
  const [reviewError, setReviewError] = useState("");

  // Safety Action state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");

  const handleInterestToggle = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("fullName", fullName);
    formData.append("bio", bio);
    formData.append("age", age);
    formData.append("gender", gender);
    formData.append("country", country);
    formData.append("city", city);
    formData.append("travelStyle", travelStyle);
    formData.append("budgetRange", budgetRange);
    formData.append("profilePicture", profilePicture);
    selectedInterests.forEach((id) => formData.append("interests", id));

    startTransition(async () => {
      const res = await updateProfile(formData);
      if (res.success) {
        setIsEditing(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  const handleStartChat = async () => {
    startTransition(async () => {
      try {
        const convId = await getOrCreateConversation(profileData.id);
        router.push(`/messages?c=${convId}`);
        router.refresh();
      } catch (err) {
        alert("Failed to start chat thread.");
      }
    });
  };

  const handleBlock = async () => {
    if (!confirm(`Are you sure you want to block ${profileData.profile?.fullName || profileData.username}? This will remove them from your searches and chats.`)) return;
    startTransition(async () => {
      const res = await blockUser(profileData.id);
      alert(res.message);
      router.push("/dashboard");
      router.refresh();
    });
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;

    startTransition(async () => {
      const res = await reportUser(profileData.id, reportReason.trim());
      alert(res.message);
      setReportReason("");
      setShowReportModal(false);
    });
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");

    if (!reviewContent.trim()) {
      setReviewError("Please write a short review.");
      return;
    }

    startTransition(async () => {
      // For demo / simple purposes, we find a mutual trip ID
      // If we don't have a direct trip ID context, we can lookup mutual accepted trips
      // We will look up if there is a mutual trip in the DB (or pass a general search).
      // Since `leaveReview` checks for mutual accepted trip:
      // Let's find first mutual trip between user and profile user
      const res = await fetch(`/api/mutual-trip?u=${profileData.id}`)
        .then((r) => r.json())
        .catch(() => null);

      const tripId = res?.tripId;

      if (!tripId) {
        setReviewError("Could not find a mutual accepted trip. You can only review companions who traveled in the same group.");
        return;
      }

      const reviewRes = await leaveReview(tripId, profileData.id, rating, reviewContent.trim());
      if (reviewRes.success) {
        setReviewContent("");
        router.refresh();
      } else {
        setReviewError(reviewRes.message);
      }
    });
  };

  const avatar = profileData.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${profileData.profile?.fullName}`;

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl">
      {/* 1. Profile Banner card */}
      <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        
        {/* Glow */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col sm:flex-row gap-5 items-center">
          <img
            src={avatar}
            alt={profileData.profile?.fullName}
            className="w-20 h-20 rounded-full object-cover border-2 border-indigo-500/20"
          />
          <div className="text-center sm:text-left space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                {profileData.profile?.fullName || profileData.username}
                {profileData.isVerified && (
                  <span className="inline-flex items-center justify-center bg-indigo-500 text-white rounded-full p-0.5 text-[10px] w-4.5 h-4.5" title="Verified TravelBuddy">
                    ✓
                  </span>
                )}
              </h1>
              {profileData.role === "ADMIN" && (
                <span className="bg-indigo-500/10 text-indigo-500 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-500/20 uppercase">
                  Staff
                </span>
              )}
            </div>

            <p className="text-sm text-slate-500">@{profileData.username}</p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs font-semibold text-slate-650 dark:text-slate-400 pt-1">
              {(profileData.profile?.city || profileData.profile?.country) && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  {profileData.profile?.city ? `${profileData.profile.city}, ` : ""}{profileData.profile?.country}
                </span>
              )}
              {profileData.profile?.age && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  {profileData.profile.age} years old • {profileData.profile.gender}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action button triggers */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto justify-center">
          {isOwnProfile ? (
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-850 dark:text-slate-250 cursor-pointer transition-colors"
            >
              <Edit2 className="w-4 h-4" />
              {isEditing ? "View Profile" : "Edit Profile"}
            </button>
          ) : (
            <>
              <button
                onClick={handleStartChat}
                disabled={isPending}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl text-white bg-indigo-650 hover:bg-indigo-600 shadow-sm cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Opening Chat...
                  </>
                ) : (
                  <>
                    <MessageSquare className="w-4 h-4" />
                    Message Partner
                  </>
                )}
              </button>

              <button
                onClick={() => setShowReportModal(true)}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-red-500/5 text-slate-450 hover:text-red-500 cursor-pointer transition-colors"
                title="Report User"
              >
                <ShieldAlert className="w-5 h-5" />
              </button>

              <button
                onClick={handleBlock}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-450 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Block User"
              >
                <Lock className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Main content split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: details or Edit mode */}
        <div className="lg:col-span-2 space-y-8">
          {isEditing && isOwnProfile ? (
            /* EDIT PROFILE FORM VIEW */
            <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-indigo-500" />
                Edit Profile Info
              </h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Avatar Image URL (Optional)
                    </label>
                    <input
                      type="url"
                      placeholder="https://example.com/pic.jpg"
                      value={profilePicture}
                      onChange={(e) => setProfilePicture(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none placeholder-slate-450"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Age
                    </label>
                    <input
                      type="number"
                      required
                      min="18"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Travel Style
                    </label>
                    <select
                      value={travelStyle}
                      onChange={(e) => setTravelStyle(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="Backpacking">Backpacking</option>
                      <option value="Luxury Travel">Luxury Travel</option>
                      <option value="Solo Travel">Solo Travel</option>
                      <option value="Adventure">Adventure</option>
                      <option value="Weekend">Weekend</option>
                      <option value="Family">Family</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Country
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Budget Range
                    </label>
                    <select
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="Low">Low (Backpacker)</option>
                      <option value="Medium">Medium (Balanced)</option>
                      <option value="High">High (Comfort/Luxury)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Bio / Travel Philosophy
                  </label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none placeholder-slate-450"
                  />
                </div>

                {/* Interest Toggles */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Select Your Travel Interests
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {allInterests.map((interest) => {
                      const isSelected = selectedInterests.includes(interest.id);
                      return (
                        <button
                          key={interest.id}
                          type="button"
                          onClick={() => handleInterestToggle(interest.id)}
                          className={`p-2.5 text-xs font-bold rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? "bg-indigo-500/10 text-indigo-500 border-indigo-500/40"
                              : "bg-white dark:bg-slate-900 text-slate-650 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          }`}
                        >
                          <span>{interest.name}</span>
                          {isSelected && <span className="w-2 h-2 rounded-full bg-indigo-500"></span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-5 py-2 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* STANDARD PUBLIC PROFILE VIEW */
            <div className="space-y-8">
              {/* Profile Details card */}
              <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
                <div>
                  <h2 className="text-sm font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Bio
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {profileData.profile?.bio || "This user hasn't written a biography yet."}
                  </p>
                </div>

                {/* Interest list tags */}
                <div>
                  <h2 className="text-sm font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-3">
                    Travel Interests
                  </h2>
                  {profileData.interests?.length === 0 ? (
                    <p className="text-xs text-slate-500">No interests selected.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {profileData.interests?.map((i: any) => (
                        <span
                          key={i.interestId}
                          className="px-3 py-1 text-xs font-semibold bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 rounded-lg border border-indigo-500/15"
                        >
                          {i.interest.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Reviews and Ratings panel */}
              <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Star className="w-5 h-5 text-indigo-500 fill-indigo-500/20" />
                    Reviews & Ratings
                  </h2>
                  <div className="flex items-center gap-1 text-sm font-bold text-slate-800 dark:text-slate-200">
                    <span>{profileData.averageRating} / 5</span>
                    <span className="text-xs text-slate-400">({profileData.totalReviews} reviews)</span>
                  </div>
                </div>

                {/* Leave feedback form (Shown only to mutual companions) */}
                {!isOwnProfile && (
                  <div className="p-5 bg-slate-50 dark:bg-slate-950 border dark:border-slate-800/80 rounded-2xl space-y-4">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1">
                      Leave Companion Feedback
                    </h3>
                    <p className="text-[10px] text-slate-400 leading-snug">
                      Write a brief review of your travel experiences with {profileData.profile?.fullName || profileData.username}. Note: You must share an accepted trip with them to write feedback.
                    </p>

                    {reviewError && (
                      <p className="text-xs text-red-500 font-semibold">{reviewError}</p>
                    )}

                    <form onSubmit={handlePostReview} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-500">Rating:</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              className="text-amber-500 cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${star <= rating ? "fill-current" : ""}`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        required
                        rows={3}
                        placeholder="Write a brief comment about their communication, budget cooperation, and reliability..."
                        value={reviewContent}
                        onChange={(e) => setReviewContent(e.target.value)}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 placeholder-slate-450 focus:outline-none"
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isPending}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
                        >
                          Submit Feedback
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Reviews List */}
                <div className="space-y-4 divide-y divide-slate-50 dark:divide-slate-800/40">
                  {profileData.reviews.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">
                      No companion reviews received yet.
                    </p>
                  ) : (
                    profileData.reviews.map((review: any) => {
                      const reviewerName = review.reviewer.profile?.fullName || review.reviewer.username;
                      const reviewerAvatar = review.reviewer.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${reviewerName}`;
                      return (
                        <div key={review.id} className="pt-4 first:pt-0 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5 text-xs font-bold">
                              <img src={reviewerAvatar} className="w-7 h-7 rounded-full object-cover" />
                              <div>
                                <p className="text-slate-800 dark:text-slate-250 font-bold">{reviewerName}</p>
                                <p className="text-[9px] text-slate-400">@{review.reviewer.username}</p>
                              </div>
                            </div>
                            <div className="flex gap-0.5 text-amber-500">
                              {Array.from({ length: review.rating }).map((_, i) => (
                                <Star key={i} className="w-3.5 h-3.5 fill-current" />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed italic">
                            "{review.content}"
                          </p>
                          <p className="text-[9px] text-slate-400 text-right font-medium">
                            {formatDate(review.createdAt)}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Column: Preferences Card & Matching Details */}
        <div className="space-y-6">
          
          {/* Travel style & budget limits details */}
          <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider">
              Travel Preferences
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-2 border-b dark:border-slate-800/80">
                <span className="text-slate-500 font-medium">Travel Style</span>
                <span className="font-bold text-slate-800 dark:text-white">{profileData.profile?.travelStyle || "Backpacking"}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b dark:border-slate-800/80">
                <span className="text-slate-500 font-medium">Budget Range</span>
                <span className="font-bold text-slate-800 dark:text-white">{profileData.profile?.budgetRange || "Medium"}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500 font-medium">Age & Gender</span>
                <span className="font-bold text-slate-800 dark:text-white">
                  {profileData.profile?.age ? `${profileData.profile.age} yrs • ` : ""}{profileData.profile?.gender || "Not specified"}
                </span>
              </div>
            </div>
          </div>

          {/* Compatibility Engine breakdown score (shown only for OTHER user profile) */}
          {!isOwnProfile && compatibility && (
            <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  Compatibility
                </h3>
                <span className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs font-bold">
                  {compatibility.score}% Match
                </span>
              </div>

              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${compatibility.score}%` }}
                ></div>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Score Explanation
                </p>
                <ul className="space-y-1.5">
                  {compatibility.reasons.map((reason, idx) => (
                    <li key={idx} className="text-xs text-slate-650 dark:text-slate-350 flex items-start gap-2 leading-relaxed">
                      <span className="text-emerald-500 mt-1 flex-shrink-0">✓</span>
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Safety Report Modal Overlay */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              Report User
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Help us keep the platform safe. Please describe what specific rules this user has broken (e.g. harassment, commercial advertising, spam accounts). Admins will audit this report.
            </p>

            <form onSubmit={handleReport} className="space-y-4">
              <textarea
                required
                rows={4}
                placeholder="Details of the violation..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-850 dark:text-slate-100 placeholder-slate-450 focus:outline-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 border border-slate-205 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
