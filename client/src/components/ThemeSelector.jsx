import { useTheme } from "next-themes";
import { DropdownMenu } from "radix-ui";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const choices = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

const ThemeSelector = () => {
  const { theme = "system", setTheme } = useTheme();
  const selected = choices.find((choice) => choice.value === theme) || choices[2];
  const SelectedIcon = selected.Icon;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-10 gap-2 rounded-xl"
          aria-label="Color theme"
          title={`Color theme: ${selected.label}`}
        >
          <SelectedIcon className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{selected.label}</span>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-40 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          <DropdownMenu.Label className="px-3 py-2 text-xs font-medium text-muted-foreground">
            Appearance
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={setTheme}>
            {choices.map((choice) => {
              const Icon = choice.Icon;
              return (
                <DropdownMenu.RadioItem
                  key={choice.value}
                  value={choice.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {choice.label}
                  <DropdownMenu.ItemIndicator className="ml-auto">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};

export default ThemeSelector;
