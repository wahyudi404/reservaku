import {
  BookingError,
  cancelMyBooking,
  findMyBooking,
  rescheduleBooking,
  serializeBooking,
} from "@/lib/booking";
import { getSettings } from "@/lib/settings";
import { errorResponse, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body.action ?? "lookup");
    const code = String(body.code ?? "");
    const whatsapp = String(body.whatsapp ?? "");

    if (action === "lookup") {
      const booking = await findMyBooking(code, whatsapp);
      if (!booking) {
        return json(
          { error: "Booking not found. Check the code and WhatsApp number." },
          404,
        );
      }
      const settings = await getSettings();
      return json({
        booking: serializeBooking(booking),
        allowCancel: settings.allowCancel,
        maxAdvanceDays: settings.maxAdvanceDays,
      });
    }

    if (action === "cancel") {
      const settings = await getSettings();
      if (!settings.allowCancel) {
        throw new BookingError(
          "Online cancellation is off. Please contact the business on WhatsApp.",
        );
      }
      const booking = await cancelMyBooking(code, whatsapp);
      return json({ booking: serializeBooking(booking) });
    }

    if (action === "reschedule") {
      const existing = await findMyBooking(code, whatsapp);
      if (!existing) {
        return json({ error: "Booking not found." }, 404);
      }
      const booking = await rescheduleBooking(
        existing.id,
        String(body.date ?? ""),
        Number(body.startMin),
      );
      return json({ booking: serializeBooking(booking) });
    }

    return json({ error: "Invalid request." }, 400);
  } catch (error) {
    return errorResponse(error);
  }
}
