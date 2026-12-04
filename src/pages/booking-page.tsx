import { BookingFlow } from "@/features/booking";

export function BookingPage() {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <h1 className="font-display text-3xl font-bold">Book Your Visit</h1>
      <div className="mt-6">
        <BookingFlow />
      </div>
    </div>
  );
}
