import { Gift, Settings } from "lucide-react";
import { Link, useLocation } from "react-router";

interface SidebarProps {
  onMobileClose?: () => void;
  userName: string;
  userEmail: string;
}

export function Sidebar({ onMobileClose, userName, userEmail }: SidebarProps) {
  const location = useLocation();

  const navItems = [
    { label: "Job Feed", href: "/jobs", icon: Gift },
    { label: "Profile & Preferences", href: "/settings", icon: Settings },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 z-40 h-dvh w-64 bg-white border-r border-slate-200 flex flex-col">
      <div className="flex-1 overflow-y-auto p-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            AP
          </div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">ApplyPilot</span>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onMobileClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition ${
                  isActive
                    ? "bg-teal-50 text-teal-800 border border-teal-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="w-6 h-6" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Profile Excerpt */}
      <div className="shrink-0 p-4 border-t border-slate-100 bg-slate-50/50 m-4 rounded-xl">
        <p className="text-xs font-semibold text-slate-900">{userName}</p>
        <p className="text-[11px] text-slate-500 truncate">{userEmail}</p>
      </div>
    </aside>
  );
}