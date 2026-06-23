"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "./auth";
import { calculateCompatibility, MatchingProfile } from "@/lib/matching";

export async function getProfile(username: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      include: {
        profile: true,
        interests: {
          include: {
            interest: true,
          },
        },
        reviewsRecd: {
          include: {
            reviewer: {
              select: {
                username: true,
                profile: {
                  select: {
                    fullName: true,
                    profilePicture: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        ratingsRecd: true,
      },
    });

    if (!user) return null;

    const avgRating =
      user.ratingsRecd.length > 0
        ? user.ratingsRecd.reduce((sum, r) => sum + r.score, 0) / user.ratingsRecd.length
        : 0;

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      isBanned: user.isBanned,
      profile: user.profile,
      interests: user.interests,
      reviews: user.reviewsRecd,
      averageRating: parseFloat(avgRating.toFixed(1)),
      totalReviews: user.reviewsRecd.length,
    };
  } catch (error) {
    console.error("Get Profile Error:", error);
    return null;
  }
}

export async function updateProfile(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, message: "Unauthorized" };
  }

  const fullName = formData.get("fullName") as string;
  const bio = formData.get("bio") as string;
  const age = formData.get("age") ? parseInt(formData.get("age") as string) : null;
  const gender = formData.get("gender") as string;
  const country = formData.get("country") as string;
  const city = formData.get("city") as string;
  const travelStyle = formData.get("travelStyle") as string;
  const budgetRange = formData.get("budgetRange") as string;
  const profilePicture = formData.get("profilePicture") as string;
  const selectedInterests = formData.getAll("interests") as string[]; // interest IDs

  try {
    // Update basic profile
    await prisma.profile.update({
      where: { userId: currentUser.id },
      data: {
        fullName,
        bio,
        age,
        gender,
        country,
        city,
        travelStyle,
        budgetRange,
        profilePicture: profilePicture || undefined,
      },
    });

    // Handle interests update relationally
    // Delete existing interests
    await prisma.userInterest.deleteMany({
      where: { userId: currentUser.id },
    });

    // Add new interests
    if (selectedInterests.length > 0) {
      await prisma.userInterest.createMany({
        data: selectedInterests.map((interestId) => ({
          userId: currentUser.id,
          interestId,
        })),
      });
    }

    // Force recalculating compatibility in background (can refresh matches cache)
    revalidatePath(`/profile/${currentUser.username}`);
    revalidatePath("/dashboard");

    return { success: true, message: "Profile updated successfully!" };
  } catch (error) {
    console.error("Update Profile Error:", error);
    return { success: false, message: "Failed to update profile." };
  }
}

export async function getMatchSuggestions() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];

  try {
    // 1. Get current user's profile with interests from User model
    const userWithInterests = await prisma.user.findUnique({
      where: { id: currentUser.id },
      include: {
        profile: true,
        interests: {
          include: {
            interest: true,
          },
        },
      },
    });

    const userProfile = userWithInterests?.profile;
    const userInterests = userWithInterests?.interests || [];

    if (!userProfile) return [];

    // 2. Fetch list of blocked user IDs (either blocked by current user, or has blocked current user)
    const blocks = await prisma.block.findMany({
      where: {
        OR: [
          { blockerId: currentUser.id },
          { blockedId: currentUser.id },
        ],
      },
    });
    const blockedUserIds = new Set(blocks.map((b) => (b.blockerId === currentUser.id ? b.blockedId : b.blockerId)));

    // 3. Fetch all other profiles
    const otherProfiles = await prisma.profile.findMany({
      where: {
        userId: {
          notIn: [currentUser.id, ...Array.from(blockedUserIds)],
        },
        user: {
          isBanned: false,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            isVerified: true,
            interests: {
              include: {
                interest: true,
              },
            },
          },
        },
      },
    });

    // Map DB profiles to format required by matching engine
    const mappedCurrentUser: MatchingProfile = {
      id: userProfile.id,
      userId: userProfile.userId,
      fullName: userProfile.fullName,
      bio: userProfile.bio,
      age: userProfile.age,
      gender: userProfile.gender,
      country: userProfile.country,
      city: userProfile.city,
      travelStyle: userProfile.travelStyle,
      budgetRange: userProfile.budgetRange,
      profilePicture: userProfile.profilePicture,
      interests: userInterests as any,
    };

    const suggestions = otherProfiles.map((profile) => {
      const mappedOther: MatchingProfile = {
        id: profile.id,
        userId: profile.userId,
        fullName: profile.fullName,
        bio: profile.bio,
        age: profile.age,
        gender: profile.gender,
        country: profile.country,
        city: profile.city,
        travelStyle: profile.travelStyle,
        budgetRange: profile.budgetRange,
        profilePicture: profile.profilePicture,
        interests: profile.user.interests as any,
      };

      const matchResult = calculateCompatibility(mappedCurrentUser, mappedOther);

      return {
        userId: profile.userId,
        username: profile.user.username,
        fullName: profile.fullName,
        profilePicture: profile.profilePicture,
        country: profile.country,
        city: profile.city,
        travelStyle: profile.travelStyle,
        isVerified: profile.user.isVerified,
        score: matchResult.score,
        reasons: matchResult.reasons,
      };
    });

    // Filter out low match scores (<30) and sort descending
    return suggestions
      .filter((s) => s.score >= 30)
      .sort((a, b) => b.score - a.score);
  } catch (error) {
    console.error("Get Match Suggestions Error:", error);
    return [];
  }
}

export async function blockUser(blockedUserId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    await prisma.block.create({
      data: {
        blockerId: currentUser.id,
        blockedId: blockedUserId,
      },
    });

    // Also leave any mutual active trips or clean up active chats
    revalidatePath("/dashboard");
    revalidatePath("/messages");
    return { success: true, message: "User blocked successfully." };
  } catch (error) {
    console.error("Block User Error:", error);
    return { success: false, message: "Failed to block user." };
  }
}

export async function reportUser(reportedUserId: string, reason: string, tripId?: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    await prisma.report.create({
      data: {
        reporterId: currentUser.id,
        reportedUserId,
        reason,
        tripId: tripId || null,
      },
    });

    return { success: true, message: "Report submitted. We will review this shortly." };
  } catch (error) {
    console.error("Report User Error:", error);
    return { success: false, message: "Failed to submit report." };
  }
}

// ---------------- Admin Services ----------------

export async function getAdminOverview() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  try {
    const totalUsers = await prisma.user.count();
    const totalTrips = await prisma.trip.count();
    const activeTrips = await prisma.trip.count({
      where: { status: "OPEN" },
    });
    const reportsCount = await prisma.report.count({
      where: { status: "PENDING" },
    });

    return {
      totalUsers,
      totalTrips,
      activeTrips,
      reportsCount,
    };
  } catch (error) {
    console.error("Get Admin Overview Error:", error);
    return { totalUsers: 0, totalTrips: 0, activeTrips: 0, reportsCount: 0 };
  }
}

export async function getAdminReports() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  try {
    return await prisma.report.findMany({
      include: {
        reporter: {
          select: {
            username: true,
          },
        },
        reportedUser: {
          select: {
            id: true,
            username: true,
            isBanned: true,
            isVerified: true,
            profile: {
              select: {
                fullName: true,
              },
            },
          },
        },
        trip: {
          select: {
            destination: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Get Admin Reports Error:", error);
    return [];
  }
}

export async function getAllUsersForAdmin() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  try {
    return await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isVerified: true,
        isBanned: true,
        createdAt: true,
        profile: {
          select: {
            fullName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Get All Users Error:", error);
    return [];
  }
}

export async function toggleVerifyUser(userId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    return { success: false, message: "Unauthorized" };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return { success: false, message: "User not found" };

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isVerified: !user.isVerified },
    });

    revalidatePath("/admin");
    return {
      success: true,
      message: `User is now ${updated.isVerified ? "verified" : "unverified"}.`,
    };
  } catch (error) {
    console.error("Toggle Verify Error:", error);
    return { success: false, message: "Failed to update verification status." };
  }
}

export async function toggleBanUser(userId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    return { success: false, message: "Unauthorized" };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return { success: false, message: "User not found" };

    if (user.role === "ADMIN") {
      return { success: false, message: "Cannot ban an administrator." };
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isBanned: !user.isBanned },
    });

    revalidatePath("/admin");
    return {
      success: true,
      message: `User has been ${updated.isBanned ? "banned" : "unbanned"}.`,
    };
  } catch (error) {
    console.error("Toggle Ban Error:", error);
    return { success: false, message: "Failed to toggle ban." };
  }
}

export async function resolveReport(reportId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    return { success: false, message: "Unauthorized" };
  }

  try {
    await prisma.report.update({
      where: { id: reportId },
      data: { status: "RESOLVED" },
    });

    revalidatePath("/admin");
    return { success: true, message: "Report marked as resolved." };
  } catch (error) {
    console.error("Resolve Report Error:", error);
    return { success: false, message: "Failed to resolve report." };
  }
}

export async function getAllInterests() {
  try {
    return await prisma.interest.findMany({
      orderBy: { name: "asc" },
    });
  } catch (error) {
    console.error("Get All Interests Error:", error);
    return [];
  }
}
