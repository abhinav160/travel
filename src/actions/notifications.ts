"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "./auth";

export async function getNotifications() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];

  try {
    return await prisma.notification.findMany({
      where: { userId: currentUser.id },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Get Notifications Error:", error);
    return [];
  }
}

export async function markNotificationAsRead(notificationId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    await prisma.notification.update({
      where: {
        id: notificationId,
        userId: currentUser.id,
      },
      data: { isRead: true },
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Mark Notification Read Error:", error);
    return { success: false, message: "Failed to mark as read." };
  }
}

export async function markAllNotificationsAsRead() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    await prisma.notification.updateMany({
      where: {
        userId: currentUser.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error);
    return { success: false, message: "Failed to mark all as read." };
  }
}

export async function getUnreadNotificationCount() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return 0;

  try {
    return await prisma.notification.count({
      where: {
        userId: currentUser.id,
        isRead: false,
      },
    });
  } catch {
    return 0;
  }
}
