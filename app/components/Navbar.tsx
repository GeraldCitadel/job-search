import { Form } from "react-router";


interface NavbarProps {
  userName: string;
  userEmail: string;
  onMobileMenuToggle: () => void;
  isMobileOpen: boolean;
}

export function Navbar({ userName, userEmail, onMobileMenuToggle, isMobileOpen }: NavbarProps) {

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 sm:ml-64 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Mobile Toggle & Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuToggle}
          aria-label="Toggle Navigation Menu"
          className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
        >
          {isMobileOpen ? (
            /* Close Icon (X) */
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            /* Hamburger Icon */
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>

        <span className="text-sm font-semibold text-slate-800 hidden sm:inline-block">
          Dashboard Shell
        </span>
      </div>

      {/* Right: User Status & Logout */}
      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <p className="text-xs font-bold text-slate-900">{userName}</p>
          <p className="text-[11px] text-slate-500">{userEmail}</p>
        </div>

        <Form method="post" action="/login">
          <input type="hidden" name="intent" value="logout" />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-burgundy-800 hover:border-burgundy-200 text-xs font-semibold transition cursor-pointer"
          >
            Sign Out
          </button>
        </Form>
      </div>
    </header>
  );
}