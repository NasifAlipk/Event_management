import {
  LayoutDashboard,
  CalendarDays,
  Ticket,
  LogOut,
  Menu,
  X,
  UserRound,
  Wallet,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";

import { useAuth } from "../../../hooks/useAuth";

export default function OrganizerProfileLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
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
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open organizer menu"
        aria-expanded={mobileOpen}
        className="mb-4 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#171e2b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm lg:hidden"
      >
        <Menu size={18} />
        Menu
      </button>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close organizer menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/65 lg:hidden"
        />
      )}
      <aside className={`${mobileOpen ? "fixed inset-y-0 left-0 z-50 block w-[min(18rem,85vw)] overflow-y-auto rounded-none shadow-2xl lg:static lg:z-auto lg:w-auto lg:overflow-visible lg:rounded-2xl lg:shadow-none" : "hidden lg:block"} rounded-2xl border border-white/10 bg-[#171e2b] p-5`}>
        {mobileOpen && (
          <button
            type="button"
            aria-label="Close organizer menu"
            onClick={() => setMobileOpen(false)}
            className="mb-4 ml-auto flex rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        )}
      <p className="text-xs uppercase tracking-[.25em] text-[#00ff85]">
        Organizer account
      </p>

      <nav onClick={() => setMobileOpen(false)} className="mt-7 flex list-none flex-col gap-2 p-0">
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
    </>
  );
}



