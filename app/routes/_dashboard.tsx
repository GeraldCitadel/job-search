import { useState } from "react";
import { Outlet, redirect, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { Navbar } from "~/components/Navbar";
import { Sidebar } from "~/components/Sidebar";
import { requireUserId } from "~/lib/auth/session.server";
import { prisma } from "~/lib/db.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const userId = await requireUserId(request);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });

  if (!user) throw redirect("/login");

  return { user };
}

export default function DashboardLayout() {
  const { user } = useLoaderData<typeof loader>();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation */}
      <Navbar
        userName={user.name}
        userEmail={user.email}
        isMobileOpen={mobileMenuOpen}
        onMobileMenuToggle={() => setMobileMenuOpen((prev) => !prev)}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar
            userName={user.name}
            userEmail={user.email}
          />
        </div>

        {/* Mobile Overlay Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            {/* Backdrop */}
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />
            {/* Drawer */}
            <div className="relative z-50 w-64 bg-white h-full shadow-2xl">
              <Sidebar
                userName={user.name}
                userEmail={user.email}
                onMobileClose={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="sm:ml-64 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}