"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Award,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Moon,
  ScrollText,
  Sun,
  Users,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";

const navItems = [
  {
    label: "Certificates",
    href: "/certificates",
    icon: Award,
  },
//   {
//     label: "Transcripts",
//     href: "/transcripts",
//     icon: ScrollText,
//   },
  {
    label: "Courses",
    href: "/courses",
    icon: GraduationCap,
  },
  {
    label: "Users",
    href: "/users",
    icon: Users,
  },
  {
    label: "Audit Logs",
    href: "/audit-logs",
    icon: ClipboardList,
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <Sidebar>
      {/* Header / Branding */}
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">TTLCC</span>
            <span className="text-xs text-muted-foreground">Certificates System</span>
          </div>
        </div>
      </SidebarHeader>

      {/* Nav */}
      <SidebarContent>
        <SidebarGroup>
         <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map(({ label, href, icon: Icon }) => {
                const isActive =
                  pathname === href || pathname.startsWith(href + "/");
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
                      <Link href={href}>
                        <Icon className="h-4 w-4" />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t border-sidebar-border px-4 py-3 flex flex-row items-center justify-between">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} HIT / TTLCC
        </p>
        <button
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-sidebar-accent text-sidebar-foreground hover:text-sidebar-accent-foreground"
          aria-label="Toggle theme"
        >
          <Sun className="h-4 w-4 dark:hidden" />
          <Moon className="h-4 w-4 hidden dark:block" />
        </button>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
