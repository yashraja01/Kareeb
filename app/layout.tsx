import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Kareeb", description: "Remember what matters to your people." };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
