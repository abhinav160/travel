"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "./auth";

interface TripFilters {
  destination?: string;
  country?: string;
  budgetMax?: number;
  startDate?: string;
  endDate?: string;
  tripType?: string;
  interestId?: string;
}

export async function getTrips(filters: TripFilters = {}) {
  const currentUser = await getCurrentUser();
  
  try {
    // Determine blocked user IDs to filter out their trips
    let blockedUserIds: string[] = [];
    if (currentUser) {
      const blocks = await prisma.block.findMany({
        where: {
          OR: [
            { blockerId: currentUser.id },
            { blockedId: currentUser.id },
          ],
        },
      });
      blockedUserIds = blocks.map((b) => (b.blockerId === currentUser.id ? b.blockedId : b.blockerId));
    }

    // Build Prisma query condition
    const where: any = {
      status: "OPEN",
      organizer: {
        isBanned: false,
        id: {
          notIn: blockedUserIds,
        },
      },
    };

    if (filters.destination) {
      where.destination = {
        contains: filters.destination,
        mode: "insensitive",
      };
    }

    if (filters.country) {
      where.country = {
        contains: filters.country,
        mode: "insensitive",
      };
    }

    if (filters.budgetMax) {
      where.budget = {
        lte: Number(filters.budgetMax),
      };
    }

    if (filters.tripType && filters.tripType !== "All") {
      where.tripType = filters.tripType;
    }

    if (filters.startDate) {
      where.startDate = {
        gte: new Date(filters.startDate),
      };
    }

    if (filters.endDate) {
      where.endDate = {
        lte: new Date(filters.endDate),
      };
    }

    if (filters.interestId && filters.interestId !== "All") {
      where.interests = {
        some: {
          interestId: filters.interestId,
        },
      };
    }

    return await prisma.trip.findMany({
      where,
      include: {
        organizer: {
          select: {
            username: true,
            isVerified: true,
            profile: {
              select: {
                fullName: true,
                profilePicture: true,
              },
            },
          },
        },
        members: {
          where: { status: "ACCEPTED" },
        },
        interests: {
          include: {
            interest: true,
          },
        },
      },
      orderBy: { startDate: "asc" },
    });
  } catch (error) {
    console.error("Get Trips Error:", error);
    return [];
  }
}

export async function getTripDetails(tripId: string) {
  try {
    return await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        organizer: {
          select: {
            id: true,
            username: true,
            isVerified: true,
            profile: {
              select: {
                fullName: true,
                profilePicture: true,
                travelStyle: true,
                budgetRange: true,
              },
            },
          },
        },
        interests: {
          include: {
            interest: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                isVerified: true,
                profile: {
                  select: {
                    fullName: true,
                    profilePicture: true,
                    travelStyle: true,
                    budgetRange: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
        expenses: {
          include: {
            paidBy: {
              select: {
                username: true,
                profile: { select: { fullName: true } },
              },
            },
            splits: {
              include: {
                user: {
                  select: {
                    username: true,
                    profile: { select: { fullName: true } },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  } catch (error) {
    console.error("Get Trip Details Error:", error);
    return null;
  }
}

export async function createTrip(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, message: "Unauthorized" };
  }

  const destination = formData.get("destination") as string;
  const country = formData.get("country") as string;
  const startDate = new Date(formData.get("startDate") as string);
  const endDate = new Date(formData.get("endDate") as string);
  const budget = parseFloat(formData.get("budget") as string);
  const description = formData.get("description") as string;
  const maxGroupSize = parseInt(formData.get("maxGroupSize") as string);
  const tripType = formData.get("tripType") as string;
  const selectedInterests = formData.getAll("interests") as string[];

  if (startDate > endDate) {
    return { success: false, message: "Start date must be before end date" };
  }

  try {
    const trip = await prisma.trip.create({
      data: {
        organizerId: currentUser.id,
        destination,
        country,
        startDate,
        endDate,
        budget,
        description,
        maxGroupSize,
        tripType,
        status: "OPEN",
        members: {
          create: {
            userId: currentUser.id,
            status: "ACCEPTED",
          },
        },
      },
    });

    if (selectedInterests.length > 0) {
      await prisma.tripInterest.createMany({
        data: selectedInterests.map((interestId) => ({
          tripId: trip.id,
          interestId,
        })),
      });
    }

    revalidatePath("/trips");
    revalidatePath("/dashboard");

    return { success: true, tripId: trip.id, message: "Trip created successfully!" };
  } catch (error) {
    console.error("Create Trip Error:", error);
    return { success: false, message: "Failed to create trip." };
  }
}

export async function editTrip(tripId: string, formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  const destination = formData.get("destination") as string;
  const country = formData.get("country") as string;
  const startDate = new Date(formData.get("startDate") as string);
  const endDate = new Date(formData.get("endDate") as string);
  const budget = parseFloat(formData.get("budget") as string);
  const description = formData.get("description") as string;
  const maxGroupSize = parseInt(formData.get("maxGroupSize") as string);
  const tripType = formData.get("tripType") as string;
  const selectedInterests = formData.getAll("interests") as string[];

  if (startDate > endDate) {
    return { success: false, message: "Start date must be before end date" };
  }

  try {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip || trip.organizerId !== currentUser.id) {
      return { success: false, message: "Unauthorized or Trip not found" };
    }

    await prisma.trip.update({
      where: { id: tripId },
      data: {
        destination,
        country,
        startDate,
        endDate,
        budget,
        description,
        maxGroupSize,
        tripType,
      },
    });

    // Update interests
    await prisma.tripInterest.deleteMany({ where: { tripId } });
    if (selectedInterests.length > 0) {
      await prisma.tripInterest.createMany({
        data: selectedInterests.map((interestId) => ({
          tripId,
          interestId,
        })),
      });
    }

    revalidatePath(`/trips/${tripId}`);
    revalidatePath("/trips");
    return { success: true, message: "Trip details updated!" };
  } catch (error) {
    console.error("Edit Trip Error:", error);
    return { success: false, message: "Failed to update trip." };
  }
}

export async function deleteTrip(tripId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) return { success: false, message: "Trip not found" };
    
    // Allow owner or admin to delete
    if (trip.organizerId !== currentUser.id && currentUser.role !== "ADMIN") {
      return { success: false, message: "Unauthorized" };
    }

    await prisma.trip.delete({ where: { id: tripId } });

    revalidatePath("/trips");
    revalidatePath("/dashboard");
    return { success: true, message: "Trip deleted successfully." };
  } catch (error) {
    console.error("Delete Trip Error:", error);
    return { success: false, message: "Failed to delete trip." };
  }
}

export async function joinTripRequest(tripId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        members: true,
      },
    });

    if (!trip) return { success: false, message: "Trip not found" };
    if (trip.status === "CLOSED") return { success: false, message: "Trip is closed for new members" };

    const alreadyMember = trip.members.find((m) => m.userId === currentUser.id);
    if (alreadyMember) {
      return { success: false, message: "Already applied or joined this trip" };
    }

    // Create pending join request
    await prisma.tripMember.create({
      data: {
        tripId,
        userId: currentUser.id,
        status: "PENDING",
      },
    });

    // Notify organizer
    const requesterName = currentUser.profile?.fullName || currentUser.username;
    await prisma.notification.create({
      data: {
        userId: trip.organizerId,
        type: "TRIP_REQUEST",
        content: `${requesterName} requested to join your trip to ${trip.destination}.`,
        link: `/trips/${tripId}`,
      },
    });

    revalidatePath(`/trips/${tripId}`);
    return { success: true, message: "Join request submitted to organizer!" };
  } catch (error) {
    console.error("Join Trip Error:", error);
    return { success: false, message: "Failed to apply." };
  }
}

export async function leaveTrip(tripId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) return { success: false, message: "Trip not found" };
    if (trip.organizerId === currentUser.id) {
      return { success: false, message: "Organizer cannot leave. You can close or delete the trip instead." };
    }

    await prisma.tripMember.delete({
      where: {
        tripId_userId: {
          tripId,
          userId: currentUser.id,
        },
      },
    });

    revalidatePath(`/trips/${tripId}`);
    revalidatePath("/dashboard");
    return { success: true, message: "You have left the trip." };
  } catch (error) {
    console.error("Leave Trip Error:", error);
    return { success: false, message: "Failed to leave trip." };
  }
}

export async function respondToJoinRequest(tripId: string, memberUserId: string, approve: boolean) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        members: { where: { status: "ACCEPTED" } },
      },
    });

    if (!trip || trip.organizerId !== currentUser.id) {
      return { success: false, message: "Unauthorized or Trip not found" };
    }

    if (approve) {
      if (trip.members.length >= trip.maxGroupSize) {
        return { success: false, message: "Trip group is already full!" };
      }

      await prisma.tripMember.update({
        where: {
          tripId_userId: {
            tripId,
            userId: memberUserId,
          },
        },
        data: { status: "ACCEPTED" },
      });

      // Notify requester
      await prisma.notification.create({
        data: {
          userId: memberUserId,
          type: "TRIP_APPROVED",
          content: `Your request to join the trip to ${trip.destination} has been approved!`,
          link: `/trips/${tripId}`,
        },
      });

      // Automatically create a message conversation channel or alert
    } else {
      // Reject: delete member request
      await prisma.tripMember.delete({
        where: {
          tripId_userId: {
            tripId,
            userId: memberUserId,
          },
        },
      });
    }

    revalidatePath(`/trips/${tripId}`);
    return { success: true, message: approve ? "Request approved!" : "Request rejected." };
  } catch (error) {
    console.error("Respond Request Error:", error);
    return { success: false, message: "Failed to process request." };
  }
}

export async function toggleTripStatus(tripId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip || trip.organizerId !== currentUser.id) {
      return { success: false, message: "Unauthorized or Trip not found" };
    }

    const newStatus = trip.status === "OPEN" ? "CLOSED" : "OPEN";
    await prisma.trip.update({
      where: { id: tripId },
      data: { status: newStatus },
    });

    revalidatePath(`/trips/${tripId}`);
    return { success: true, message: `Trip status set to ${newStatus}.` };
  } catch (error) {
    console.error("Toggle Trip Status Error:", error);
    return { success: false, message: "Failed to toggle status." };
  }
}

export async function getOrCreateTripConversation(tripId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("Unauthorized");

  // Get all accepted members of this trip
  const acceptedMembers = await prisma.tripMember.findMany({
    where: { tripId, status: "ACCEPTED" },
  });

  const isMember = acceptedMembers.some((m) => m.userId === currentUser.id);
  if (!isMember) throw new Error("Not a member of this trip");

  // Check if conversation exists
  let conv = await prisma.conversation.findUnique({
    where: { id: tripId },
  });

  if (!conv) {
    // Create conversation with same ID as trip
    conv = await prisma.conversation.create({
      data: { id: tripId },
    });
  }

  // Sync members
  for (const member of acceptedMembers) {
    await prisma.conversationMember.upsert({
      where: {
        conversationId_userId: {
          conversationId: tripId,
          userId: member.userId,
        },
      },
      update: {},
      create: {
        conversationId: tripId,
        userId: member.userId,
      },
    });
  }

  return conv.id;
}
