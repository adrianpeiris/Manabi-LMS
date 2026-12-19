import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Manabi LMS — AI-Native Learning Management System",
  description:
    "Full-featured Learning Management System with Courses, Modules, Assignments, Gradebook, Paragraph Confusion Heatmap, AI Pre-Flight Rubric Coach, Oral Mastery Checks & AI Course Builder.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-slate-50 text-slate-900 selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
