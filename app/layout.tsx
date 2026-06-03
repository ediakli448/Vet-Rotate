import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vet-Rotate — שיבוץ רוטציות קליניות",
  description: "מערכת שיבוץ רוטציות לסטודנטים שנה ד' וטרינריה",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
