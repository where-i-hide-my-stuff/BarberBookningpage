import { useEffect, type ReactNode } from "react";
import { AdminPage } from "@/pages/admin-page";
import { AppointmentsPage } from "@/pages/appointments-page";
import { LoginPage, RegisterPage } from "@/pages/auth-pages";
import { BookingPage } from "@/pages/booking-page";
import { HomePage } from "@/pages/home-page";
import { usePathname } from "@/shared/lib/router";
import { Layout } from "./layout";

type Route = { title: string; element: ReactNode };

const ROUTES: Record<string, Route> = {
  "/": { title: "Blade & Co. | Barbershop", element: <HomePage /> },
  "/book": { title: "Book a Visit | Blade & Co.", element: <BookingPage /> },
  "/login": { title: "Log In | Blade & Co.", element: <LoginPage /> },
  "/register": { title: "Create an Account | Blade & Co.", element: <RegisterPage /> },
  "/appointments": { title: "My Appointments | Blade & Co.", element: <AppointmentsPage /> },
  "/admin": { title: "Admin | Blade & Co.", element: <AdminPage /> },
};

export default function App() {
  const pathname = usePathname();
  const route = ROUTES[pathname] ?? ROUTES["/"];

  useEffect(() => {
    document.title = route.title;
  }, [route.title]);

  return <Layout>{route.element}</Layout>;
}
