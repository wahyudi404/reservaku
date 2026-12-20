import { NextResponse } from "next/server";
import { BookingError } from "./booking";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(error: unknown) {
  if (error instanceof BookingError) {
    return json({ error: error.message }, error.status);
  }
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return json({ error: "Please sign in as admin." }, 401);
  }
  console.error(error);
  return json({ error: "Something went wrong. Please try again." }, 500);
}
