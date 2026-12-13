import { Outlet } from 'react-router';

import AppSidebar from '@components/AppSidebar.jsx';
import ThemeToggle from '@components/ThemeToggle.jsx';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@core/ui/sidebar.jsx';

// The signed-in app shell: sidebar on the left, the current page on the right.
export default function AppLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      {/* `min-w-0` lets the page area shrink below its content's width, so a wide table scrolls
          inside its own card instead of making the whole page scroll sideways. */}
      <SidebarInset className="min-w-0">
        {/* The page scrolls (the browser's own scroll); the top bar stays pinned above it. */}
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger />
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
