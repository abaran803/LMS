import { Outlet } from 'react-router';

import AppSidebar from '@components/AppSidebar.jsx';
import ThemeToggle from '@components/ThemeToggle.jsx';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@core/ui/sidebar.jsx';

// The signed-in app shell: sidebar on the left, the current page on the right.
export default function AppLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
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
