import Link from "next/link";
import { Image, Link as LinkIcon, CheckCircle2 } from "lucide-react";

interface SidebarNavProps {
  pathname: string;
  onClose?: () => void;
}

export function SidebarNav({ pathname, onClose }: SidebarNavProps) {
  const navItems = [
    { href: "/screenshots", label: "Screenshots", icon: Image },
    { href: "/links", label: "Links", icon: LinkIcon },
    { href: "/tasks", label: "Focus Board", icon: CheckCircle2 },
  ];

  return (
    <nav className="p-4 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => onClose?.()}
            className={`flex items-center gap-3 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${
              isActive
                ? "bg-zinc-100 text-black shadow-sm"
                : "text-zinc-500 hover:bg-zinc-50 hover:text-black"
            }`}
          >
            <Icon
              size={18}
              className={isActive ? "text-[#f06548]" : "text-zinc-400"}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
