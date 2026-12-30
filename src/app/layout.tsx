import type { Metadata } from "next";
import { Jost } from "next/font/google";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/ui/site-header";
import { getCurrentUser } from "@/features/accounts/current-user";
import { signOut } from "@/features/accounts/sign-out-action";
import "@/styles/globals.css";

// Next.js downloads the font at build time and serves it from our own site.
// theme.css reads the variable to set the default font.
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: { default: "Stillgood", template: "%s | Stillgood" },
  description: "A vintage-only resale marketplace with themed seller stores.",
};

/** Wraps every page with the document shell, global styles and header. */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={jost.variable}>
      <body>
        <SiteHeader signOutAction={user && signOut} />
        {children}
      </body>
    </html>
  );
}
