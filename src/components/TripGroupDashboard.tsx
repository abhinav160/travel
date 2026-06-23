"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar,
  Wallet,
  Users,
  Compass,
  MapPin,
  Shield,
  MessageSquare,
  DollarSign,
  Info,
  UserCheck,
  Send,
  Loader2,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import {
  joinTripRequest,
  leaveTrip,
  respondToJoinRequest,
  toggleTripStatus,
  deleteTrip,
  getOrCreateTripConversation,
} from "@/actions/trips";
import { sendMessage, getMessages } from "@/actions/messages";
import { formatDate, formatCurrency } from "@/lib/utils";
import ExpenseSplitter from "./ExpenseSplitter";

interface TripGroupDashboardProps {
  trip: any;
  currentUserId: string;
}

export default function TripGroupDashboard({ trip, currentUserId }: TripGroupDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "discussion" | "expenses">("overview");
  const [isPending, startTransition] = useTransition();

  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatPollTimer = useRef<NodeJS.Timeout | null>(null);

  const isOrganizer = trip.organizerId === currentUserId;
  const acceptedMembers = trip.members.filter((m: any) => m.status === "ACCEPTED");
  const pendingMembers = trip.members.filter((m: any) => m.status === "PENDING");
  const myMembership = trip.members.find((m: any) => m.userId === currentUserId);
  const isAcceptedMember = myMembership?.status === "ACCEPTED";
  const isPendingMember = myMembership?.status === "PENDING";

  const totalMembers = acceptedMembers.length;
  const slotsLeft = trip.maxGroupSize - totalMembers;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Sync / create Conversation and handle chat polling
  useEffect(() => {
    if (activeTab !== "discussion" || !isAcceptedMember) {
      if (chatPollTimer.current) clearInterval(chatPollTimer.current);
      return;
    }

    const initGroupChat = async () => {
      setLoadingChat(true);
      try {
        await getOrCreateTripConversation(trip.id);
        const data = await getMessages(trip.id);
        setChatMessages(data);
        setTimeout(scrollToBottom, 50);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingChat(false);
      }
    };

    initGroupChat();

    // Poll every 3 seconds for group messages
    const pollMessages = async () => {
      if (document.visibilityState !== "visible") return;
      const data = await getMessages(trip.id);
      if (data.length !== chatMessages.length) {
        setChatMessages(data);
        setTimeout(scrollToBottom, 50);
      }
    };

    chatPollTimer.current = setInterval(pollMessages, 3000);

    return () => {
      if (chatPollTimer.current) clearInterval(chatPollTimer.current);
    };
  }, [activeTab, isAcceptedMember, trip.id, chatMessages.length]);

  const handleJoin = async () => {
    startTransition(async () => {
      const res = await joinTripRequest(trip.id);
      alert(res.message);
      router.refresh();
    });
  };

  const handleLeave = async () => {
    if (!confirm("Are you sure you want to leave this group?")) return;
    startTransition(async () => {
      const res = await leaveTrip(trip.id);
      alert(res.message);
      router.push("/dashboard");
      router.refresh();
    });
  };

  const handleToggleStatus = async () => {
    startTransition(async () => {
      const res = await toggleTripStatus(trip.id);
      alert(res.message);
      router.refresh();
    });
  };

  const handleDelete = async () => {
    if (!confirm("CRITICAL: Are you sure you want to delete this trip? This action is permanent and deletes all message logs and expenses.")) return;
    startTransition(async () => {
      const res = await deleteTrip(trip.id);
      alert(res.message);
      router.push("/trips");
      router.refresh();
    });
  };

  const handleResponse = async (memberId: string, approve: boolean) => {
    startTransition(async () => {
      const res = await respondToJoinRequest(trip.id, memberId, approve);
      alert(res.message);
      router.refresh();
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const messageText = inputText.trim();
    setInputText("");

    // Optimistic UI updates
    const optMessage = {
      id: Math.random().toString(),
      content: messageText,
      createdAt: new Date(),
      senderId: currentUserId,
      sender: {
        username: "me",
        profile: { fullName: "You", profilePicture: null },
      },
    };

    setChatMessages((prev) => [...prev, optMessage]);
    setTimeout(scrollToBottom, 50);

    const res = await sendMessage(trip.id, messageText);
    if (!res.success) {
      alert("Failed to send message.");
    } else {
      const data = await getMessages(trip.id);
      setChatMessages(data);
      setTimeout(scrollToBottom, 50);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Trip Header Metadata Banner */}
      <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              {trip.tripType}
            </span>
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                trip.status === "OPEN"
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                  : "bg-red-500/10 text-red-500 border-red-500/20"
              }`}
            >
              {trip.status === "OPEN" ? "Open for Buddies" : "Closed Group"}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
            {trip.destination}
          </h1>

          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <MapPin className="w-3.5 h-3.5 text-indigo-500" />
            {trip.country}
          </p>
        </div>

        {/* Global Join/Leave/Admin Toggles */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          {isOrganizer ? (
            <>
              <button
                onClick={handleToggleStatus}
                disabled={isPending}
                className="flex-grow md:flex-grow-0 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-750 transition-colors cursor-pointer"
              >
                {trip.status === "OPEN" ? (
                  <>
                    <ToggleRight className="w-4 h-4 text-emerald-500" />
                    Close Trip Signup
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-4 h-4 text-slate-400" />
                    Open Signups
                  </>
                )}
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="flex-grow md:flex-grow-0 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete Trip
              </button>
            </>
          ) : (
            <>
              {!myMembership && trip.status === "OPEN" && (
                <button
                  onClick={handleJoin}
                  disabled={isPending || slotsLeft <= 0}
                  className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl text-white bg-indigo-650 hover:bg-indigo-600 transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  {slotsLeft > 0 ? "Request to Join Group" : "Trip Full"}
                </button>
              )}
              {isPendingMember && (
                <button
                  disabled
                  className="w-full md:w-auto px-5 py-2.5 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border dark:border-slate-750 flex items-center justify-center gap-1.5"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Join Request Pending
                </button>
              )}
              {isAcceptedMember && (
                <button
                  onClick={handleLeave}
                  disabled={isPending}
                  className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl text-red-500 border border-red-500/10 hover:bg-red-500/5 transition-colors cursor-pointer"
                >
                  Leave Travel Group
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* 2. Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "overview"
              ? "border-indigo-500 text-indigo-500"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Info className="w-4 h-4" />
          Overview
        </button>
        {isAcceptedMember && (
          <>
            <button
              onClick={() => setActiveTab("discussion")}
              className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === "discussion"
                  ? "border-indigo-500 text-indigo-500"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Shared Discussion
            </button>
            <button
              onClick={() => setActiveTab("expenses")}
              className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === "expenses"
                  ? "border-indigo-500 text-indigo-500"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <DollarSign className="w-4 h-4" />
              Expense Splitting
            </button>
          </>
        )}
      </div>

      {/* 3. Tab Contents */}
      <div className="py-2">
        {/* Tab A: Overview */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Overview details left col */}
            <div className="lg:col-span-2 space-y-6">
              {/* Trip Cards details metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-indigo-500" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Start Date</p>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {formatDate(trip.startDate)}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-indigo-500" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">End Date</p>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {formatDate(trip.endDate)}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                  <Wallet className="w-5 h-5 text-indigo-500" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Budget Limit</p>
                    <p className="text-xs font-extrabold text-slate-800 dark:text-emerald-400">
                      {formatCurrency(trip.budget)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                  Itinerary & Description
                </h3>
                <p className="text-sm text-slate-650 dark:text-slate-350 leading-relaxed whitespace-pre-wrap">
                  {trip.description}
                </p>
              </div>

              {/* Related tags */}
              {trip.interests.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    Trip Interests
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {trip.interests.map((ti: any) => (
                      <span
                        key={ti.interestId}
                        className="px-2.5 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg border dark:border-slate-750"
                      >
                        {ti.interest.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Organizer moderation request list */}
              {isOrganizer && pendingMembers.length > 0 && (
                <div className="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 space-y-4">
                  <h3 className="text-sm font-bold text-indigo-500 flex items-center gap-2">
                    <UserCheck className="w-4 h-4" />
                    Pending Join Requests ({pendingMembers.length})
                  </h3>
                  <div className="space-y-3">
                    {pendingMembers.map((member: any) => {
                      const name = member.user.profile?.fullName || member.user.username;
                      const avatar = member.user.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;
                      return (
                        <div
                          key={member.id}
                          className="p-3 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-xl flex items-center justify-between gap-4 text-xs font-semibold"
                        >
                          <div className="flex items-center gap-3">
                            <img src={avatar} className="w-8 h-8 rounded-full object-cover" />
                            <div>
                              <Link href={`/profile/${member.user.username}`} className="hover:underline font-bold text-slate-900 dark:text-white">
                                {name}
                              </Link>
                              <p className="text-[10px] text-slate-400">@{member.user.username}</p>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleResponse(member.userId, true)}
                              disabled={isPending}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer font-bold text-xs"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleResponse(member.userId, false)}
                              disabled={isPending}
                              className="px-3 py-1.5 border border-slate-205 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg cursor-pointer font-bold text-xs"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Members right sidebar */}
            <div className="space-y-6">
              {/* Host organizer card */}
              <div className="p-5 border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 rounded-2xl space-y-4">
                <h3 className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-indigo-500" />
                  Trip Organizer
                </h3>
                <div className="flex items-center gap-3">
                  <img
                    src={
                      trip.organizer.profile?.profilePicture ||
                      `https://api.dicebear.com/7.x/initials/svg?seed=${trip.organizer.username}`
                    }
                    alt={trip.organizer.username}
                    className="w-11 h-11 rounded-full object-cover border"
                  />
                  <div>
                    <Link
                      href={`/profile/${trip.organizer.username}`}
                      className="text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-500 transition-colors flex items-center gap-1"
                    >
                      {trip.organizer.profile?.fullName || trip.organizer.username}
                      {trip.organizer.isVerified && (
                        <span className="inline-flex items-center justify-center bg-indigo-500 text-white rounded-full p-0.5 text-[8px] w-3.5 h-3.5">
                          ✓
                        </span>
                      )}
                    </Link>
                    <p className="text-[10px] text-slate-400">@{trip.organizer.username}</p>
                  </div>
                </div>
              </div>

              {/* Members accepted card */}
              <div className="p-5 border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-455 dark:text-slate-400 uppercase tracking-wider">
                    Accepted Members ({totalMembers} / {trip.maxGroupSize})
                  </h3>
                  {slotsLeft > 0 ? (
                    <span className="text-[10px] text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/15">
                      {slotsLeft} slots free
                    </span>
                  ) : (
                    <span className="text-[10px] text-red-500 font-bold bg-red-500/10 px-2 py-0.5 rounded-full border border-red-500/15">
                      Group Full
                    </span>
                  )}
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {acceptedMembers.map((member: any) => {
                    const name = member.user.profile?.fullName || member.user.username;
                    const avatar = member.user.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;
                    return (
                      <div key={member.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <img src={avatar} className="w-7 h-7 rounded-full object-cover" />
                          <div>
                            <Link href={`/profile/${member.user.username}`} className="font-bold text-slate-800 dark:text-slate-200 hover:text-indigo-500">
                              {name}
                            </Link>
                            <p className="text-[9px] text-slate-400">@{member.user.username}</p>
                          </div>
                        </div>
                        {member.userId === trip.organizerId && (
                          <span className="text-[9px] font-bold text-indigo-500 uppercase">Organizer</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab B: Discussion Board */}
        {activeTab === "discussion" && isAcceptedMember && (
          <div className="border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-22rem)] min-h-[400px] animate-fade-in">
            {/* Discussion log header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
              <h3 className="text-xs font-bold text-slate-850 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                Group Chat & Coordination
              </h3>
            </div>

            {/* Bubble list */}
            <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50/10 dark:bg-slate-950/10">
              {loadingChat ? (
                <div className="h-full flex items-center justify-center text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-450 p-6">
                  <Compass className="w-10 h-10 text-slate-350 dark:text-slate-700 mb-2" />
                  <p className="text-sm font-bold text-slate-750 dark:text-slate-350">Group chat is empty</p>
                  <p className="text-xs mt-1">Introduce yourself and start planning the itinerary together!</p>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isMe = msg.senderId === currentUserId;
                  const name = msg.sender.profile?.fullName || msg.sender.username;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                      <div className="flex items-end gap-2 max-w-[75%]">
                        {!isMe && (
                          <img
                            src={
                              msg.sender.profile?.profilePicture ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${name}`
                            }
                            alt={name}
                            className="w-7 h-7 rounded-full object-cover border"
                          />
                        )}
                        <div
                          className={`px-4 py-2 rounded-2xl text-sm leading-relaxed ${
                            isMe
                              ? "bg-indigo-600 text-white rounded-br-none"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none border border-slate-205 dark:border-slate-700/30"
                          }`}
                        >
                          {!isMe && (
                            <p className="text-[10px] font-bold text-indigo-550 dark:text-indigo-400 mb-0.5">
                              {name}
                            </p>
                          )}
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

            {/* Input area */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3">
              <input
                type="text"
                placeholder="Type your message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-grow px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder-slate-450"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Tab C: Expenses Tracker */}
        {activeTab === "expenses" && isAcceptedMember && (
          <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8 animate-in fade-in duration-200">
            <ExpenseSplitter
              tripId={trip.id}
              expenses={trip.expenses}
              members={acceptedMembers}
              currentUserId={currentUserId}
            />
          </div>
        )}
      </div>
    </div>
  );
}
