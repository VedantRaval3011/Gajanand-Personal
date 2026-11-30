import dbConnect from '@/lib/dbConnect';
import { resetPin } from '@/lib/pinAuth';
import { errorResponse, respond } from '@/lib/daybook/http';

export const dynamic = 'force-dynamic';

// POST: generate a new PIN and email it to PERSONAL_PIN_EMAIL. The PIN is never in the response.
export async function POST() {
  try {
    await dbConnect();
    await resetPin();
    return respond({ message: 'A new PIN has been sent to your email.' }, 200);
  } catch (error) {
    return errorResponse(error);
  }
}
