import { useEffect } from "react";
import { BookingPage } from "@/pages/booking-page";
import { HomePage } from "@/pages/home-page";
import { Layout } from "./layout";
import { usePathname } from "@/shared/lib/router";

const BOOKING_PATH = "/book";

export default function App() {
  const pathname = usePathname();
  const isBooking = pathname === BOOKING_PATH;

  useEffect(() => {
    document.title = isBooking ? "Book a Visit | Blade & Co." : "Blade & Co. | Barbershop";
  }, [isBooking]);

  return <Layout>{isBooking ? <BookingPage /> : <HomePage />}</Layout>;
}
