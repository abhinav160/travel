"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "./auth";

export async function getOrCreateConversation(targetUserId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error("Unauthorized");

  if (currentUser.id === targetUserId) {
    throw new Error("Cannot chat with yourself");
  }

  try {
    // 1. Check if conversation already exists between these two users
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        AND: [
          { members: { some: { userId: currentUser.id } } },
          { members: { some: { userId: targetUserId } } },
        ],
      },
      select: { id: true },
    });

    if (existingConversation) {
      return existingConversation.id;
    }

    // 2. Otherwise, create a new conversation
    const newConv = await prisma.conversation.create({
      data: {
        members: {
          create: [
            { userId: currentUser.id },
            { userId: targetUserId },
          ],
        },
      },
    });

    return newConv.id;
  } catch (error) {
    console.error("Get Or Create Conversation Error:", error);
    throw new Error("Failed to initialize conversation");
  }
}

export async function getConversations() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];

  try {
    // Find conversations where the user is a member
    const conversations = await prisma.conversation.findMany({
      where: {
        members: {
          some: { userId: currentUser.id },
        },
      },
      include: {
        members: {
          where: {
            userId: { not: currentUser.id },
          },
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
                  },
                },
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return conversations.map((conv) => {
      const otherMember = conv.members[0]?.user;
      const lastMessage = conv.messages[0];

      // Calculate unread count for current user
      // We will count how many messages in this conversation were sent by the other user and are unread
      // Note: in a production setting, this would be query-optimized.
      return {
        id: conv.id,
        updatedAt: conv.updatedAt,
        otherUser: {
          id: otherMember?.id,
          username: otherMember?.username,
          fullName: otherMember?.profile?.fullName || otherMember?.username,
          profilePicture: otherMember?.profile?.profilePicture,
          isVerified: otherMember?.isVerified,
        },
        lastMessage: lastMessage
          ? {
              content: lastMessage.content,
              createdAt: lastMessage.createdAt,
              senderId: lastMessage.senderId,
            }
          : null,
      };
    });
  } catch (error) {
    console.error("Get Conversations Error:", error);
    return [];
  }
}

export async function getMessages(conversationId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];

  try {
    // Check membership first
    const isMember = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId: currentUser.id,
        },
      },
    });

    if (!isMember) {
      throw new Error("Unauthorized access to conversation");
    }

    // Fetch messages
    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: {
            id: true,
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
    });

    // Mark messages as read asynchronously
    await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: currentUser.id },
        isRead: false,
      },
      data: { isRead: true },
    });

    return messages;
  } catch (error) {
    console.error("Get Messages Error:", error);
    return [];
  }
}

export async function sendMessage(conversationId: string, content: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  if (!content || content.trim() === "") {
    return { success: false, message: "Message content cannot be empty" };
  }

  try {
    // Create the message in DB
    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: currentUser.id,
        content: content.trim(),
      },
    });

    // Update conversation updatedAt timestamp to float it to top
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // Send notifications to the other member
    const otherMemberRecord = await prisma.conversationMember.findFirst({
      where: {
        conversationId,
        userId: { not: currentUser.id },
      },
    });

    if (otherMemberRecord) {
      // Find if we should alert
      const senderName = currentUser.profile?.fullName || currentUser.username;
      await prisma.notification.create({
        data: {
          userId: otherMemberRecord.userId,
          type: "NEW_MESSAGE",
          content: `New message from ${senderName}: "${content.substring(0, 30)}${content.length > 30 ? "..." : ""}"`,
          link: `/messages?c=${conversationId}`,
        },
      });
    }

    return { success: true, message };
  } catch (error) {
    console.error("Send Message Error:", error);
    return { success: false, message: "Failed to send message" };
  }
}

export async function getUnreadMessageCount() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return 0;

  try {
    const unreadCount = await prisma.message.count({
      where: {
        conversation: {
          members: {
            some: { userId: currentUser.id },
          },
        },
        senderId: { not: currentUser.id },
        isRead: false,
      },
    });
    return unreadCount;
  } catch {
    return 0;
  }
}
