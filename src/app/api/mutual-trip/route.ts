import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/actions/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const targetUserId = searchParams.get("u");

  if (!targetUserId) {
    return NextResponse.json({ error: "Missing user ID parameter" }, { status: 400 });
  }

  try {
    // Find a trip where BOTH current user and target user are accepted members
    const mutualTrip = await prisma.trip.findFirst({
      where: {
        AND: [
          {
            members: {
              some: {
                userId: currentUser.id,
                status: "ACCEPTED",
              },
            },
          },
          {
            members: {
              some: {
                userId: targetUserId,
                status: "ACCEPTED",
              },
            },
          },
        ],
      },
      select: { id: true },
    });

    if (mutualTrip) {
      return NextResponse.json({ tripId: mutualTrip.id });
    }

    return NextResponse.json({ tripId: null });
  } catch (error) {
    console.error("API Mutual Trip Error:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
