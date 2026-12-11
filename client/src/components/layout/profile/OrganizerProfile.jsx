import {
  LayoutDashboard,
  CalendarDays,
  Ticket,
  LogOut,
  UserRound,
  Wallet,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../../hooks/useAuth";

export default function OrganizerProfileLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const profileActive = location.pathname === "/profile";
  const couponsActive = location.pathname.startsWith("/coupons");
  const dashboardActive = location.pathname.startsWith("/organizer-dashboard");
  const eventsActive = location.pathname.startsWith("/my-events");

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="hidden rounded-2xl border border-white/10 bg-[#171e2b] p-5 lg:block">
      <p className="text-xs uppercase tracking-[.25em] text-[#00ff85]">
        Organizer account
      </p>

      <nav className="mt-7 flex list-none flex-col gap-2 p-0">
        <Link
          to="/profile"
          className={`flex w-full items-center gap-2 rounded-lg px-4 py-2.5 font-semibold ${
            profileActive
              ? "bg-[#00ff85] text-black"
              : "text-slate-300 hover:bg-white/10"
          }`}
        >
          <UserRound size={16} />
          Profile
        </Link>

        <Link
          to="/my-events"
          className={`flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left ${eventsActive ? "bg-[#00ff85] text-black" : "text-slate-300 hover:bg-white/10"}`}
        >
          <CalendarDays size={16} />
          My Events
        </Link>

        <Link
          to="/organizer-dashboard"
          className={`flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left ${dashboardActive ? "bg-[#00ff85] text-black" : "text-slate-300 hover:bg-white/10"}`}
        >
          <LayoutDashboard size={16} />
          Dashboard
        </Link>

        <Link
          to="/coupons"
          className={`flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left ${couponsActive ? "bg-[#00ff85] text-black" : "text-slate-300 hover:bg-white/10"}`}
        >
          <Ticket size={16} />
          Coupon
        </Link>

        <Link
          to="/organizer-wallet"
          className={`flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left ${location.pathname.startsWith("/organizer-wallet") ? "bg-[#00ff85] text-black" : "text-slate-300 hover:bg-white/10"}`}
        >
          <Wallet size={16} />
          Wallet
        </Link>

        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left text-red-300 hover:bg-red-400/10"
        >
          <LogOut size={16} />
          Logout
        </button>
      </nav>
    </aside>
  );
}



