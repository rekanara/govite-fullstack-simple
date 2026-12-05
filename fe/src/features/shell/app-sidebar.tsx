import { Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { AppLogo } from "@/components/app-logo"
import { NavMain } from "@/features/shell/nav-main"
import { useNavGroups } from "@/features/shell/nav-items"
import { systemApi } from "@/features/system/api"
import { useAuth } from "@/lib/auth-context"
import { usePublicSettings } from "@/lib/public-settings"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const groups = useNavGroups()
  const settings = usePublicSettings()
  const appName = settings.data?.appName ?? "Rekanara"
  const logoUrl = settings.data?.logoUrl ?? null

  return (
    <Sidebar {...props}>
      <SidebarHeader className="h-16 justify-center border-b px-3 py-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/admin/dashboard">
                <AppLogo logoUrl={logoUrl} className="size-7!" />
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {appName}
                  </span>
                  <span className="truncate text-2xs text-muted-foreground">
                    Admin panel
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <NavMain key={g.label} label={g.label} items={g.items} />
        ))}
      </SidebarContent>
      <ServiceStatus />
    </Sidebar>
  )
}

// Status + version footer. /system/status needs settings.manage, so other
// roles see no footer. Shares the System status page's query (and cache).
function ServiceStatus() {
  const { can } = useAuth()
  const allowed = can("settings", "manage")
  const status = useQuery({
    queryKey: ["system", "status"],
    queryFn: systemApi.status,
    refetchInterval: 60_000,
    enabled: allowed,
  })
  const data = status.data
  if (!allowed || !data) return null
  // Same reading as the System status page: an unconfigured Redis reports down.
  const down = (
    [
      ["Database", data.checks.database],
      ["Redis", data.checks.redis],
    ] as const
  )
    .filter(([, c]) => c.status !== "up")
    .map(([name]) => name)
  const healthy = down.length === 0

  return (
    <SidebarFooter className="mx-2 gap-1 border-t px-2 pt-3 pb-3.5 text-xs">
      <Link
        to="/admin/administration/system"
        className="flex items-center gap-1.5 hover:underline"
      >
        <span
          aria-hidden
          className={
            healthy
              ? "size-[7px] rounded-full bg-success"
              : "size-[7px] rounded-full bg-warning"
          }
        />
        {healthy ? "All services normal" : `${down.join(", ")} down`}
      </Link>
      <span className="text-subtle-foreground">
        {data.environment}
        {data.version && ` · ${data.version}`}
      </span>
    </SidebarFooter>
  )
}
