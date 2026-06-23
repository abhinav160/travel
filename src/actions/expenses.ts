"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "./auth";

export async function addExpense(
  tripId: string,
  description: string,
  amount: number,
  paidById: string,
  splitUserIds: string[]
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  if (amount <= 0) {
    return { success: false, message: "Amount must be greater than zero." };
  }

  if (splitUserIds.length === 0) {
    return { success: false, message: "Select at least one member to split with." };
  }

  try {
    const shareAmount = amount / splitUserIds.length;

    // 1. Create the base Expense
    const expense = await prisma.expense.create({
      data: {
        tripId,
        description,
        amount,
        paidById,
      },
    });

    // 2. Create Splits for all selected members
    await prisma.expenseSplit.createMany({
      data: splitUserIds.map((userId) => ({
        expenseId: expense.id,
        userId,
        amount: shareAmount,
        // The payer's share is automatically settled
        isPaid: userId === paidById,
      })),
    });

    revalidatePath(`/trips/${tripId}`);
    return { success: true, message: "Expense added and split successfully!" };
  } catch (error) {
    console.error("Add Expense Error:", error);
    return { success: false, message: "Failed to add expense." };
  }
}

export async function settleExpenseSplit(splitId: string, tripId: string) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, message: "Unauthorized" };

  try {
    // Settle split
    await prisma.expenseSplit.update({
      where: { id: splitId },
      data: { isPaid: true },
    });

    revalidatePath(`/trips/${tripId}`);
    return { success: true, message: "Expense split marked as paid/settled!" };
  } catch (error) {
    console.error("Settle Split Error:", error);
    return { success: false, message: "Failed to settle expense." };
  }
}

export interface Debt {
  fromId: string;
  fromName: string;
  fromUsername: string;
  toId: string;
  toName: string;
  toUsername: string;
  amount: number;
}

export async function getTripBalances(tripId: string) {
  try {
    // 1. Fetch all trip members
    const members = await prisma.tripMember.findMany({
      where: { tripId, status: "ACCEPTED" },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            profile: { select: { fullName: true } },
          },
        },
      },
    });

    const userNames: { [id: string]: { name: string; username: string } } = {};
    members.forEach((m: any) => {
      userNames[m.userId] = {
        name: m.user.profile?.fullName || m.user.username,
        username: m.user.username,
      };
    });

    // 2. Fetch all expenses with splits for this trip
    const expenses = await prisma.expense.findMany({
      where: { tripId },
      include: {
        splits: true,
      },
    });

    // 3. Calculate net balances
    // Let balance[A] = net amount A is owed (+ positive) or owes (- negative)
    const balances: { [userId: string]: number } = {};
    members.forEach((m: any) => {
      balances[m.userId] = 0;
    });

    expenses.forEach((exp) => {
      const payerId = exp.paidById;
      
      exp.splits.forEach((split) => {
        const borrowerId = split.userId;
        
        // Skip settled splits
        if (split.isPaid) return;

        // If not paid, borrower owes payer the split amount
        // Payer's balance increases, borrower's balance decreases
        if (balances[payerId] !== undefined) {
          balances[payerId] += split.amount;
        }
        if (balances[borrowerId] !== undefined) {
          balances[borrowerId] -= split.amount;
        }
      });
    });

    // 4. Resolve debts using a greedy algorithm
    // Separate into debtors (negative balance) and creditors (positive balance)
    const debtors = Object.keys(balances)
      .filter((id) => balances[id] < -0.01)
      .map((id) => ({ id, balance: balances[id] }))
      .sort((a, b) => a.balance - b.balance); // Most negative first

    const creditors = Object.keys(balances)
      .filter((id) => balances[id] > 0.01)
      .map((id) => ({ id, balance: balances[id] }))
      .sort((a, b) => b.balance - a.balance); // Most positive first

    const debts: Debt[] = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];

      const amountToSettle = Math.min(Math.abs(debtor.balance), creditor.balance);

      if (amountToSettle > 0.01) {
        debts.push({
          fromId: debtor.id,
          fromName: userNames[debtor.id]?.name || debtor.id,
          fromUsername: userNames[debtor.id]?.username || "",
          toId: creditor.id,
          toName: userNames[creditor.id]?.name || creditor.id,
          toUsername: userNames[creditor.id]?.username || "",
          amount: parseFloat(amountToSettle.toFixed(2)),
        });
      }

      debtor.balance += amountToSettle;
      creditor.balance -= amountToSettle;

      if (Math.abs(debtor.balance) < 0.01) i++;
      if (creditor.balance < 0.01) j++;
    }

    return debts;
  } catch (error) {
    console.error("Get Trip Balances Error:", error);
    return [];
  }
}
