import { createBooking, serializeBooking } from "@/lib/booking";
import { errorResponse, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const booking = await createBooking({
      serviceId: Number(body.serviceId),
      staffId: body.staffId ? Number(body.staffId) : null,
      date: String(body.date ?? ""),
      startMin: Number(body.startMin),
      customerName: String(body.customerName ?? ""),
      whatsapp: String(body.whatsapp ?? ""),
      notes: String(body.notes ?? ""),
    });
    return json({ booking: serializeBooking(booking) }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
