import { slotsForAnyone, slotsForStaff } from "@/lib/booking";
import { errorResponse, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const serviceId = Number(params.get("serviceId"));
    const staffParam = params.get("staffId");
    const date = params.get("date") ?? "";
    const exclude = params.get("excludeBookingId");
    if (!serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return json({ error: "Invalid request." }, 400);
    }
    const slots =
      staffParam && staffParam !== "any"
        ? await slotsForStaff(
            serviceId,
            Number(staffParam),
            date,
            exclude ? Number(exclude) : undefined,
          )
        : await slotsForAnyone(serviceId, date);
    return json({ slots });
  } catch (error) {
    return errorResponse(error);
  }
}
