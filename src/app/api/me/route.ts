import { NextResponse } from "next/server";
import { getActiveUser, getBackendMode, listCreditTransactions } from "@/lib/db";

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) {
      return NextResponse.json({ user: null, transactions: [], mode: getBackendMode() });
    }
    const transactions = await listCreditTransactions(user.id);
    return NextResponse.json({
      user,
      transactions,
      mode: getBackendMode(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load wallet" },
      { status: 500 }
    );
  }
}
