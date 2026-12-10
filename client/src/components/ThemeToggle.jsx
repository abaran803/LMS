import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';

import { THEMES } from '@constants/theme.js';
import { Button } from '@core/ui/button.jsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@core/ui/dropdown-menu.jsx';
import { selectTheme, themeChanged } from '@store/slices/themeSlice.js';

const OPTIONS = [
  { value: THEMES.LIGHT, label: 'Light', icon: SunIcon },
  { value: THEMES.DARK, label: 'Dark', icon: MoonIcon },
  { value: THEMES.SYSTEM, label: 'System', icon: MonitorIcon },
];

// Header button: a sun in light mode, a moon in dark mode (by the `.dark` class, so 'system'
// shows what is on screen). Opens a menu to pick light, dark or system.
const ThemeToggle = () => {
  const theme = useSelector(selectTheme);
  const dispatch = useDispatch();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme">
          <SunIcon className="dark:hidden" />
          <MoonIcon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => dispatch(themeChanged(value))}
        >
          {OPTIONS.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ThemeToggle;
