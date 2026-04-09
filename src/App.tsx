/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import SQLGenerator from "./components/SQLGenerator";
import { Toaster } from "@/components/ui/sonner";

export default function App() {
  return (
    <div className="min-h-screen bg-[#f8fbff] font-sans antialiased">
      <SQLGenerator />
      <Toaster position="top-center" />
    </div>
  );
}

