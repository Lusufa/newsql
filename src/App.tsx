/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import SQLGenerator from "./components/SQLGenerator";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/src/components/theme-provider";

export default function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <div className="min-h-screen transition-colors duration-500 bg-background font-sans antialiased">
        <SQLGenerator />
        <Toaster position="top-center" />
      </div>
    </ThemeProvider>
  );
}

