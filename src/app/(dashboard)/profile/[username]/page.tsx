import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { getProfile, getAllInterests } from "@/actions/profile";
import { calculateCompatibility, MatchingProfile } from "@/lib/matching";
import UserProfileDashboard from "@/components/UserProfileDashboard";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ username: string }>;
}

export default async function UserProfilePage({ params }: PageProps) {
  // Await params dynamically (Next.js 15/16 conventions)
  const { username } = await params;

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  // Execute database queries in parallel
  const [profileData, allInterests] = await Promise.all([
    getProfile(username),
    getAllInterests(),
  ]);

  if (!profileData) {
    notFound();
  }

  // Calculate compatibility if viewing another user's profile
  let compatibility = null;
  if (profileData.id !== currentUser.id && profileData.profile && currentUser.id) {
    // We need to fetch the current user's profile to compare
    const myProfile = await getProfile(currentUser.username);
    if (myProfile?.profile) {
      const mappedCurrentUser: MatchingProfile = {
        id: myProfile.profile.id,
        userId: myProfile.id,
        fullName: myProfile.profile.fullName,
        bio: myProfile.profile.bio,
        age: myProfile.profile.age,
        gender: myProfile.profile.gender,
        country: myProfile.profile.country,
        city: myProfile.profile.city,
        travelStyle: myProfile.profile.travelStyle,
        budgetRange: myProfile.profile.budgetRange,
        profilePicture: myProfile.profile.profilePicture,
        interests: myProfile.interests as any,
      };

      const mappedOther: MatchingProfile = {
        id: profileData.profile.id,
        userId: profileData.id,
        fullName: profileData.profile.fullName,
        bio: profileData.profile.bio,
        age: profileData.profile.age,
        gender: profileData.profile.gender,
        country: profileData.profile.country,
        city: profileData.profile.city,
        travelStyle: profileData.profile.travelStyle,
        budgetRange: profileData.profile.budgetRange,
        profilePicture: profileData.profile.profilePicture,
        interests: profileData.interests as any,
      };

      compatibility = calculateCompatibility(mappedCurrentUser, mappedOther);
    }
  }

  return (
    <UserProfileDashboard
      profileData={profileData}
      currentUser={currentUser}
      allInterests={allInterests as any}
      compatibility={compatibility}
    />
  );
}
