import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/useTheme.js';
import { Button } from '../ui/index.js';

function ThemeToggle({ className = '', showLabel = true, ...props }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      leftIcon={
        theme === 'dark' ? (
          <Sun aria-hidden="true" className="size-4" />
        ) : (
          <Moon aria-hidden="true" className="size-4" />
        )
      }
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      {...props}
    >
      {showLabel ? `${theme === 'dark' ? 'Light' : 'Dark'} mode` : null}
    </Button>
  );
}

export default ThemeToggle;
