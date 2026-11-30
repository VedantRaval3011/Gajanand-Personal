import { NextRequest } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import { endSession, getStatus, hasSession, startSession, verifyPin } from '@/lib/pinAuth';
import { errorResponse, readJson, respond } from '@/lib/daybook/http';

export const dynamic = 'force-dynamic';

// GET: am I logged in, is a PIN set, is login paused?
export async function GET() {
  try {
    await dbConnect();
    const [authed, status] = await Promise.all([hasSession(), getStatus()]);
    return respond({ authed, pinSet: status.pinSet, lockedUntil: status.lockedUntil }, 200);
  } catch (error) {
    return errorResponse(error);
  }
}

// POST { pin }: log in.
export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const { pin } = await readJson(req);
    await verifyPin(pin);
    await startSession();
    return respond({ authed: true }, 200);
  } catch (error) {
    return errorResponse(error);
  }
}

// DELETE: log out.
export async function DELETE() {
  await endSession();
  return respond({ authed: false }, 200);
}
