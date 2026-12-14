import { ThemeProvider as NextThemeProvider } from "next-themes";

const ThemeProvider = ({ children }) => (
  <NextThemeProvider
    attribute="class"
    storageKey="expensify-theme"
    defaultTheme="system"
    enableSystem
    enableColorScheme
    disableTransitionOnChange
  >
    {children}
  </NextThemeProvider>
);

export default ThemeProvider;
