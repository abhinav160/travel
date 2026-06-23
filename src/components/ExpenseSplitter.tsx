"use client";

import { useState, useTransition, useEffect } from "react";
import { PlusCircle, Wallet, Users, FileSpreadsheet, Check, DollarSign } from "lucide-react";
import { addExpense, settleExpenseSplit, getTripBalances, Debt } from "@/actions/expenses";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ExpenseItem {
  id: string;
  description: string;
  amount: number;
  paidById: string;
  paidBy: {
    username: string;
    profile: { fullName: string } | null;
  };
  splits: {
    id: string;
    userId: string;
    amount: number;
    isPaid: boolean;
    user: {
      username: string;
      profile: { fullName: string } | null;
    };
  }[];
  createdAt: Date;
}

interface ExpenseSplitterProps {
  tripId: string;
  expenses: ExpenseItem[];
  members: {
    userId: string;
    user: {
      id: string;
      username: string;
      profile: { fullName: string; profilePicture: string | null } | null;
    };
  }[];
  currentUserId: string;
}

export default function ExpenseSplitter({
  tripId,
  expenses,
  members,
  currentUserId,
}: ExpenseSplitterProps) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState(currentUserId);
  const [selectedMembers, setSelectedMembers] = useState<string[]>(members.map((m) => m.userId));
  const [balances, setBalances] = useState<Debt[]>([]);
  const [isPending, startTransition] = useTransition();
  const [showAddForm, setShowAddForm] = useState(false);

  // Fetch simplified balances on load and expense updates
  useEffect(() => {
    const fetchBalances = async () => {
      const data = await getTripBalances(tripId);
      setBalances(data);
    };
    fetchBalances();
  }, [tripId, expenses]);

  const handleSelectAll = () => {
    if (selectedMembers.length === members.length) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(members.map((m) => m.userId));
    }
  };

  const handleMemberToggle = (userId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !amount || parseFloat(amount) <= 0 || selectedMembers.length === 0) return;

    startTransition(async () => {
      const res = await addExpense(
        tripId,
        description.trim(),
        parseFloat(amount),
        paidById,
        selectedMembers
      );

      if (res.success) {
        setDescription("");
        setAmount("");
        setShowAddForm(false);
      } else {
        alert(res.message);
      }
    });
  };

  const handleSettle = async (splitId: string) => {
    startTransition(async () => {
      const res = await settleExpenseSplit(splitId, tripId);
      if (!res.success) {
        alert(res.message);
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Column 1 & 2: Expenses list & Add Form */}
      <div className="lg:col-span-2 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-500" />
            Expenses Log
          </h3>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Add Expense
          </button>
        </div>

        {/* Add Expense Form */}
        {showAddForm && (
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 animate-in fade-in slide-in-from-top-2 duration-200">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4">
              Add New Group Expense
            </h4>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Cab Fare, Hotel Stay"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    placeholder="E.g. 5000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 placeholder-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Paid By
                  </label>
                  <select
                    value={paidById}
                    onChange={(e) => setPaidById(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.user.profile?.fullName || m.user.username}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 flex justify-between">
                    <span>Split With</span>
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-indigo-500 hover:text-indigo-400 font-bold"
                    >
                      {selectedMembers.length === members.length ? "Deselect All" : "Select All"}
                    </button>
                  </label>

                  <div className="max-h-32 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-950 space-y-2">
                    {members.map((m) => {
                      const isChecked = selectedMembers.includes(m.userId);
                      return (
                        <label
                          key={m.userId}
                          className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleMemberToggle(m.userId)}
                            className="rounded border-slate-300 dark:border-slate-750 text-indigo-600 focus:ring-indigo-500/20 w-4 h-4"
                          />
                          {m.user.profile?.fullName || m.user.username}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? "Adding..." : "Confirm Split"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Expenses List View */}
        <div className="space-y-4">
          {expenses.length === 0 ? (
            <div className="text-center p-8 bg-slate-50/50 dark:bg-slate-900/20 border border-slate-200/50 dark:border-slate-800/80 rounded-2xl">
              <Wallet className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-bold text-slate-750 dark:text-slate-350">
                No Expenses Logged Yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Add your hotel bookings, taxi bills, or restaurant splits to track group spending.
              </p>
            </div>
          ) : (
            expenses.map((exp) => {
              const payerName = exp.paidBy.profile?.fullName || exp.paidBy.username;
              
              // Find current user's specific split in this expense (if any)
              const mySplit = exp.splits.find((s) => s.userId === currentUserId);
              const isPayer = exp.paidById === currentUserId;

              return (
                <div
                  key={exp.id}
                  className="p-5 border border-slate-200 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/30 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {exp.description}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Paid by <span className="font-semibold text-slate-700 dark:text-slate-300">{payerName}</span> on {formatDate(exp.createdAt)}
                    </p>
                    {/* List of participants mini */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Split among:</span>
                      {exp.splits.map((s) => {
                        const name = s.user.profile?.fullName || s.user.username;
                        return (
                          <span
                            key={s.id}
                            className={`px-2 py-0.5 text-[10px] rounded-full border font-medium ${
                              s.isPaid
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                : "bg-red-500/10 text-red-500 border-red-500/20"
                            }`}
                            title={s.isPaid ? "Paid" : "Owes"}
                          >
                            {name} (₹{Math.round(s.amount)})
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-5 justify-between md:justify-end">
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Amount</p>
                      <p className="text-base font-extrabold text-slate-900 dark:text-indigo-400">
                        {formatCurrency(exp.amount)}
                      </p>
                    </div>

                    {/* Settlement actions */}
                    {mySplit && !isPayer && !mySplit.isPaid && (
                      <button
                        onClick={() => handleSettle(mySplit.id)}
                        disabled={isPending}
                        className="px-3.5 py-1.5 text-xs font-bold rounded-xl text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 active:bg-emerald-500/30 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Settle Share (₹{Math.round(mySplit.amount)})
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Column 3: Simplified Balances Summary */}
      <div className="space-y-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-500" />
          Net Balances
        </h3>

        <div className="bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed">
            Here are the net balances. The platform automatically aggregates and simplifies all logged bills to find the absolute minimum transactions needed.
          </p>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/40">
            {balances.length === 0 ? (
              <div className="py-6 text-center text-slate-500 dark:text-slate-400 text-sm">
                🎉 All balances are settled! No one owes anything.
              </div>
            ) : (
              balances.map((debt, index) => {
                const isMeDebtor = debt.fromId === currentUserId;
                const isMeCreditor = debt.toId === currentUserId;

                return (
                  <div key={index} className="py-4 flex items-center justify-between text-sm">
                    <div className="space-y-1">
                      <p className="text-slate-800 dark:text-slate-250 font-medium">
                        {isMeDebtor ? (
                          <span>You owe <span className="font-bold text-slate-900 dark:text-white">{debt.toName}</span></span>
                        ) : isMeCreditor ? (
                          <span><span className="font-bold text-slate-900 dark:text-white">{debt.fromName}</span> owes you</span>
                        ) : (
                          <span><span className="font-bold">{debt.fromName}</span> owes <span className="font-bold">{debt.toName}</span></span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">
                        Direct Settlement
                      </p>
                    </div>

                    <div className="text-right">
                      <p className={`font-extrabold text-base ${isMeDebtor ? "text-red-500" : isMeCreditor ? "text-emerald-500" : "text-slate-700 dark:text-slate-300"}`}>
                        {isMeDebtor ? "-" : isMeCreditor ? "+" : ""}{formatCurrency(debt.amount)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
