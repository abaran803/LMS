import { BookOpenIcon } from 'lucide-react';
import { Outlet } from 'react-router';

// Signed-out pages (login, register, password reset…): the logo over one centred column, no
// sidebar.
export default function AuthLayout() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <BookOpenIcon className="size-4.5" />
          </span>
          <span className="font-heading text-xl font-bold">Folio</span>
        </div>
        <Outlet />
      </div>
    </main>
  );
}
