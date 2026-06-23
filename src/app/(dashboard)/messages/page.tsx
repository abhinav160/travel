import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { getConversations } from "@/actions/messages";
import ChatArea from "@/components/ChatArea";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function MessagesPage({ searchParams }: PageProps) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  // Await searchParams dynamically (Next.js 15/16 conventions)
  const resolvedSearchParams = await searchParams;
  const activeConversationId = typeof resolvedSearchParams.c === "string" ? resolvedSearchParams.c : undefined;

  const conversations = await getConversations();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Inbox Messaging
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Chat in real-time with compatible matches and travel group members.
        </p>
      </div>

      <ChatArea
        initialConversations={conversations as any}
        currentUser={{ id: currentUser.id, username: currentUser.username }}
        defaultSelectedConversationId={activeConversationId}
      />
    </div>
  );
}
