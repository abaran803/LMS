import { useNavigation } from 'react-router';

/**
 * A thin bar across the top of the screen while the router is loading the next page (its
 * lazy chunk). Mounted once, in `RootLayout`.
 */
const NavProgress = () => {
  const navigation = useNavigation();
  if (navigation.state === 'idle') return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary-soft"
    >
      <div className="h-full w-1/4 animate-nav-progress bg-primary" />
    </div>
  );
};

export default NavProgress;
