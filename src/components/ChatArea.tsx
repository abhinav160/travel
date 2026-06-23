"use client";

import { useEffect, useState, useRef, useTransition } from "react";
import { Send, MessageSquare, Compass, ShieldAlert, Sparkles } from "lucide-react";
import { getMessages, sendMessage, getConversations } from "@/actions/messages";
import { formatDate } from "@/lib/utils";

interface ConversationItem {
  id: string;
  updatedAt: Date;
  otherUser: {
    id: string;
    username: string;
    fullName: string;
    profilePicture: string | null;
    isVerified: boolean;
  };
  lastMessage: {
    content: string;
    createdAt: Date;
    senderId: string;
  } | null;
}

interface MessageItem {
  id: string;
  content: string;
  createdAt: Date;
  senderId: string;
  sender: {
    id: string;
    username: string;
    profile: {
      fullName: string;
      profilePicture: string | null;
    } | null;
  };
}

interface ChatAreaProps {
  initialConversations: ConversationItem[];
  currentUser: {
    id: string;
    username: string;
  };
  defaultSelectedConversationId?: string;
}

export default function ChatArea({
  initialConversations,
  currentUser,
  defaultSelectedConversationId,
}: ChatAreaProps) {
  const [conversations, setConversations] = useState<ConversationItem[]>(initialConversations);
  const [activeConvId, setActiveConvId] = useState<string | null>(defaultSelectedConversationId || null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isPending, startTransition] = useTransition();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingTimer = useRef<NodeJS.Timeout | null>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Fetch messages when active conversation changes
  useEffect(() => {
    if (!activeConvId) return;

    const fetchInitialMessages = async () => {
      setLoadingMessages(true);
      const data = await getMessages(activeConvId);
      setMessages(data as any);
      setLoadingMessages(false);
      setTimeout(scrollToBottom, 50);
    };

    fetchInitialMessages();
  }, [activeConvId]);

  // Set up polling for messages and conversations list
  useEffect(() => {
    const pollData = async () => {
      // Only poll if tab/window is visible to optimize server load
      if (document.visibilityState !== "visible") return;

      if (activeConvId) {
        const freshMessages = await getMessages(activeConvId);
        // Only update if there are new messages to avoid layout re-renders
        if (freshMessages.length !== messages.length) {
          setMessages(freshMessages as any);
          setTimeout(scrollToBottom, 50);
        }
      }

      const freshConversations = await getConversations();
      setConversations(freshConversations as any);
    };

    // Poll every 3 seconds
    pollingTimer.current = setInterval(pollData, 3000);

    return () => {
      if (pollingTimer.current) {
        clearInterval(pollingTimer.current);
      }
    };
  }, [activeConvId, messages.length]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !inputText.trim()) return;

    const messageText = inputText.trim();
    setInputText("");

    // Optimistic UI update
    const optimisticMessage: any = {
      id: Math.random().toString(),
      content: messageText,
      createdAt: new Date(),
      senderId: currentUser.id,
      sender: {
        id: currentUser.id,
        username: currentUser.username,
        profile: {
          fullName: "You",
          profilePicture: null,
        },
      },
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setTimeout(scrollToBottom, 50);

    const res = await sendMessage(activeConvId, messageText);
    if (!res.success) {
      // Revert optimistic update or alert error
      console.error(res.message);
    } else {
      // Pull fresh messages immediately
      const freshMessages = await getMessages(activeConvId);
      setMessages(freshMessages as any);
      setTimeout(scrollToBottom, 50);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeConvId);

  return (
    <div className="w-full h-[calc(100vh-12rem)] min-h-[500px] border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl overflow-hidden flex">
      {/* 1. Conversations Sidebar */}
      <div className="w-full md:w-80 border-r border-slate-200 dark:border-slate-800 flex flex-col flex-shrink-0">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-500" />
            Chats
          </h2>
          {conversations.length > 0 && (
            <span className="bg-indigo-500/10 text-indigo-500 text-xs font-semibold px-2 py-0.5 rounded-full border border-indigo-500/20">
              {conversations.length} Active
            </span>
          )}
        </div>

        {/* Conversations List */}
        <div className="flex-grow overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/40">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-slate-500 dark:text-slate-400">
              <Compass className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">No chats found.</p>
              <p className="text-xs mt-1 text-slate-400 dark:text-slate-500">
                Match with users or visit user profiles to start a conversation!
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConvId;
              const hasMessage = !!conv.lastMessage;
              const avatar = conv.otherUser.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${conv.otherUser.fullName}`;

              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveConvId(conv.id)}
                  className={`w-full p-4 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    isActive
                      ? "bg-slate-100/80 dark:bg-slate-800/80 border-l-4 border-indigo-500"
                      : "hover:bg-slate-50/50 dark:hover:bg-slate-900/40"
                  }`}
                >
                  <img
                    src={avatar}
                    alt={conv.otherUser.fullName}
                    className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-800 flex-shrink-0"
                  />
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 truncate">
                        {conv.otherUser.fullName}
                        {conv.otherUser.isVerified && (
                          <span className="inline-flex items-center justify-center bg-indigo-500 text-white rounded-full w-3.5 h-3.5 text-[8px]">
                            ✓
                          </span>
                        )}
                      </p>
                      {hasMessage && (
                        <span className="text-[10px] text-slate-400">
                          {formatDate(conv.lastMessage!.createdAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {hasMessage
                        ? conv.lastMessage!.senderId === currentUser.id
                          ? `You: ${conv.lastMessage!.content}`
                          : conv.lastMessage!.content
                        : "Start of a new conversation"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Message Pane */}
      <div className={`flex-grow flex flex-col h-full ${!activeConvId ? "hidden md:flex" : "flex"}`}>
        {activeConvId && activeConv ? (
          <>
            {/* Header info */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={
                    activeConv.otherUser.profilePicture ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${activeConv.otherUser.fullName}`
                  }
                  alt={activeConv.otherUser.fullName}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1">
                    {activeConv.otherUser.fullName}
                    {activeConv.otherUser.isVerified && (
                      <span className="inline-flex items-center justify-center bg-indigo-500 text-white rounded-full w-3.5 h-3.5 text-[8px]">
                        ✓
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    @{activeConv.otherUser.username}
                  </p>
                </div>
              </div>
            </div>

            {/* Message bubbles list */}
            <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50/20 dark:bg-slate-950/20">
              {loadingMessages ? (
                <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-500"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500">
                  <Sparkles className="w-10 h-10 text-indigo-500 mb-2 opacity-55" />
                  <p className="text-sm font-bold">This is the start of your journey.</p>
                  <p className="text-xs mt-1">Send a message to introduce yourself!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderId === currentUser.id;
                  const senderName = msg.sender.profile?.fullName || msg.sender.username;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                    >
                      <div className="flex items-end gap-2 max-w-[70%]">
                        {!isMe && (
                          <img
                            src={
                              msg.sender.profile?.profilePicture ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${senderName}`
                            }
                            alt={senderName}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                          />
                        )}
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMe
                              ? "bg-indigo-600 text-white rounded-br-none"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-850 dark:text-slate-100 rounded-bl-none border border-slate-200/50 dark:border-slate-700/30"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                      <span className="text-[9px] text-slate-400 mt-1 px-1 font-medium">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input field */}
            <form
              onSubmit={handleSendMessage}
              className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3"
            >
              <input
                type="text"
                placeholder="Type a message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-grow px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder-slate-450"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white rounded-xl shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500 bg-slate-50/10 dark:bg-slate-900/10">
            <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-350">
              No Conversation Selected
            </p>
            <p className="text-xs max-w-xs mt-1 text-slate-500">
              Choose an active chat thread from the left or click "Message Partner" on their profile.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
