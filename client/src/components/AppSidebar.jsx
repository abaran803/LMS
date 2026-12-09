import {
  BookOpenIcon,
  BookOpenTextIcon,
  BookPlusIcon,
  CalendarIcon,
  HistoryIcon,
  LogOutIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react';
import { Link, NavLink, useMatch } from 'react-router';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@core/ui/sidebar.jsx';
import { useCurrentUser } from '@hooks/useCurrentUser.js';

const LIBRARY_ITEMS = [
  { to: ROUTES.BOOKS, label: 'Catalogue', icon: BookOpenTextIcon },
  { to: ROUTES.LOANS, label: 'My loans', icon: CalendarIcon },
  { to: ROUTES.HISTORY, label: 'History & fines', icon: HistoryIcon },
  { to: ROUTES.PROFILE, label: 'Profile', icon: UserIcon },
];

const ADMIN_ITEMS = [
  { to: ROUTES.ADMIN_BOOKS, label: 'Manage books', icon: BookPlusIcon },
  { to: ROUTES.ADMIN_USERS, label: 'Manage users', icon: UsersIcon },
];

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// Active styles follow the prototype: soft teal background, teal text.
function NavItem({ to, label, icon: Icon }) {
  const isActive = Boolean(useMatch({ path: to, end: false }));
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        tooltip={label}
        className="h-10 text-muted-foreground data-active:bg-primary-soft data-active:font-semibold data-active:text-primary"
      >
        <NavLink to={to} onClick={() => setOpenMobile(false)}>
          <Icon />
          <span>{label}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavGroup({ label, items }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-[11px] font-semibold tracking-[0.08em] uppercase">
        {label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export default function AppSidebar() {
  const user = useCurrentUser();
  const isAdmin = user.accountType === ACCOUNT_TYPES.ADMIN;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to={ROUTES.HOME} className="flex items-center gap-2.5 p-1">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <BookOpenIcon className="size-4.5" />
          </span>
          <span className="font-heading text-xl font-bold group-data-[collapsible=icon]:hidden">
            Folio
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <NavGroup label="Library" items={LIBRARY_ITEMS} />
        {isAdmin && <NavGroup label="Admin" items={ADMIN_ITEMS} />}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-info-soft text-xs font-bold text-info">
            {getInitials(user.name)}
          </span>
          <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <span className="block truncate font-semibold">{user.name}</span>
            <span className="block text-xs text-muted-foreground capitalize">
              {user.accountType}
            </span>
          </span>
          {/* Placeholder: real sign-out comes in module A, part 3. */}
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            className="group-data-[collapsible=icon]:hidden"
          >
            <Link to={ROUTES.LOGIN}>
              <LogOutIcon />
            </Link>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
