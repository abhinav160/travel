"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "./auth";

export async function leaveReview(
  tripId: string,
  revieweeId: string,
  rating: number,
  content: string
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  if (currentUser.id === revieweeId) {
    return { success: false, message: "You cannot review yourself." };
  }

  if (rating < 1 || rating > 5) {
    return { success: false, message: "Rating must be between 1 and 5." };
  }

  try {
    // 1. Verify that both users were indeed accepted members of this trip
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        members: {
          where: {
            userId: { in: [currentUser.id, revieweeId] },
            status: "ACCEPTED",
          },
        },
      },
    });

    if (!trip || trip.members.length < 2) {
      return {
        success: false,
        message: "You can only review travel partners from the same accepted trip.",
      };
    }

    // 2. Check if a review already exists for this trip
    const existing = await prisma.review.findUnique({
      where: {
        reviewerId_revieweeId_tripId: {
          reviewerId: currentUser.id,
          revieweeId,
          tripId,
        },
      },
    });

    if (existing) {
      return { success: false, message: "You have already reviewed this partner for this trip." };
    }

    // 3. Create the review
    await prisma.review.create({
      data: {
        reviewerId: currentUser.id,
        revieweeId,
        tripId,
        rating,
        content: content.trim(),
      },
    });

    // 4. Create the Rating entry
    await prisma.rating.create({
      data: {
        raterId: currentUser.id,
        rateeId: revieweeId,
        score: rating,
      },
    });

    // 5. Notify the reviewee
    const reviewerName = currentUser.profile?.fullName || currentUser.username;
    await prisma.notification.create({
      data: {
        userId: revieweeId,
        type: "REVIEW_RECEIVED",
        content: `${reviewerName} left you a ${rating}-star review.`,
        link: `/profile/${revieweeId}`,
      },
    });

    // Fetch reviewee's username for revalidation
    const revieweeUser = await prisma.user.findUnique({
      where: { id: revieweeId },
      select: { username: true },
    });

    if (revieweeUser) {
      revalidatePath(`/profile/${revieweeUser.username}`);
    }

    return { success: true, message: "Review posted successfully!" };
  } catch (error) {
    console.error("Leave Review Error:", error);
    return { success: false, message: "Failed to leave review." };
  }
}
