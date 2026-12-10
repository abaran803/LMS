import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@core/ui/button.jsx';
import { Input } from '@core/ui/input.jsx';
import { cn } from '@utils/cn.js';

// A password `Input` with a button that shows or hides what was typed. Takes every `Input` prop
// (including `ref`, so it works with React Hook Form's `{...field}`).
const PasswordInput = ({ className, ...props }) => {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOffIcon : EyeIcon;

  return (
    <div className="relative">
      <Input type={isVisible ? 'text' : 'password'} className={cn('pr-9', className)} {...props} />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-1/2 right-0.5 -translate-y-1/2 text-muted-foreground"
        aria-label={isVisible ? 'Hide password' : 'Show password'}
        aria-pressed={isVisible}
        disabled={props.disabled}
        onClick={() => setIsVisible((visible) => !visible)}
      >
        <Icon />
      </Button>
    </div>
  );
};

export default PasswordInput;
