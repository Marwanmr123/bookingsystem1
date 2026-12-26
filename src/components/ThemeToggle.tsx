import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const apply = (next: boolean) => {
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  };
  useEffect(() => {
    try {
      apply(localStorage.getItem("theme") === "dark");
    } catch {
      // Storage can be blocked; stay on the light theme.
    }
  }, []);
  return (
    <Button type="button" variant="outline" size="icon" className="size-9 shrink-0 rounded-full"
      aria-label="Dark mode" aria-pressed={dark}
      onClick={() => {
        apply(!dark);
        try {
          localStorage.setItem("theme", dark ? "light" : "dark");
        } catch {
          // Not saved, but still applied for this visit.
        }
      }}>
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
