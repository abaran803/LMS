import { Outlet } from 'react-router';

// Signed-out pages (login, register, password reset…): one centred column, no sidebar.
export default function AuthLayout() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </main>
  );
}
