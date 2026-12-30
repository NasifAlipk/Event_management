import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BadgeDollarSign,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Coins,
  LayoutDashboard,
  LogOut,
  Settings,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";
import Header from "./Header";

export default function Layout({ children }) {
  const { logout, user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const item = (path, label, Icon) => (
    <Link
      to={path}
      onClick={() => setMobileMenuOpen(false)}
      className={`flex items-center gap-3 rounded-lg px-4 py-3 ${location.pathname === path || (path !== "/admin" && location.pathname.startsWith(`${path}/`)) ? "bg-[#00ff85] text-black" : "text-gray-300 hover:bg-white/10"}`}
    >
      <Icon size={18} />
      {label}
    </Link>
  );
  return (
    <div className="flex min-h-screen bg-[#0f0c29] text-white">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-x-0 bottom-0 top-[4.5rem] z-30 bg-black/60 md:hidden"
        />
      )}
      <aside className={`${mobileMenuOpen ? "fixed bottom-0 left-0 top-[4.5rem] z-40 block w-[min(16rem,85vw)] overflow-y-auto shadow-2xl md:static md:z-auto md:w-64 md:overflow-visible md:shadow-none" : "hidden w-64 md:block"} shrink-0 border-r border-white/10 bg-[#15132c] p-5`}>
        <h2 className="mb-8 text-xl font-semibold text-[#00ff85]">
          Eventora Admin
        </h2>
        <nav className="space-y-2">
          {item("/admin", "Dashboard", LayoutDashboard)}
          {[
            ["Customers", Users, "/admin/customers"],
            ["Applications", ClipboardList, "/admin/applications"],
            ["Events", CalendarDays, "/admin/events"],
            ["Tickets", Ticket, "/admin/tickets"],
            ["Coupons", BadgeDollarSign, "/admin/coupons"],
            // ["Achievements", BarChart3],
            ["Finance", Coins, "/admin/finance"],
            ["Subscription", BarChart3, "/admin/subscription"],
            // ["Subscription", Settings, "/admin/subscription"],
          ].map(([label, Icon, path]) =>
            path ? (
              item(path, label, Icon)
            ) : (
              <button
                key={label}
                type="button"
                className="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-4 py-3 text-left text-gray-500"
              >
                <Icon size={18} />
                {label}
              </button>
            ),
          )}
          {item("/admin/profile", "Profile", UserRound)}
        </nav>
        <Link
          to="/admin/profile"
          onClick={() => setMobileMenuOpen(false)}
          className="mt-10 block border-t border-white/10 pt-5"
        >
          <p className="truncate text-sm font-semibold text-white">
            {user?.first_name || user?.username}
          </p>
          <p className="truncate text-xs text-gray-400">{user?.email}</p>
        </Link>
        <button
          onClick={() => { setMobileMenuOpen(false); logout(); }}
          className="mt-10 flex w-full items-center gap-3 rounded-lg px-4 py-3 text-red-300 hover:bg-white/10"
        >
          <LogOut size={18} /> Logout
        </button>
      </aside>
      <main className="min-w-0 flex-1">
        <Header onMenuClick={() => setMobileMenuOpen((open) => !open)} menuOpen={mobileMenuOpen} />
        {children}
      </main>
    </div>
  );
}
