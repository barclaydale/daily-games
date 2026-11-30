"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs">
      {[["/", "Play"], ["/flags", "Flags"], ["/records", "Records"]].map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
