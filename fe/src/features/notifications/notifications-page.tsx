import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ListCard,
  ListState,
  ListToolbar,
  Pagination,
} from "@/components/list-controls"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/components/page"
import { notificationsApi } from "@/features/notifications/api"

export function NotificationsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const params = { page, limit, unreadOnly }
  const list = useQuery({
    queryKey: ["notifications", params],
    queryFn: () => notificationsApi.list(params),
  })
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["notifications"] })
  const read = useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: invalidate,
  })
  const readAll = useMutation({
    mutationFn: notificationsApi.readAll,
    onSuccess: invalidate,
  })
  const unread = Number(list.data?.meta.unreadCount ?? 0)

  return (
    <>
      <PageHeader
        title="Notifications"
        description={`${unread} unread`}
        actions={
          <Button
            variant="outline"
            disabled={unread === 0 || readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            Mark all read
          </Button>
        }
      />

      <ListCard>
        <ListToolbar>
          <div role="group" aria-label="Filter" className="flex gap-1">
            {(
              [
                [false, "All"],
                [true, "Unread"],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={label}
                size="sm"
                variant="ghost"
                aria-pressed={unreadOnly === value}
                className="text-muted-foreground aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-primary-ink"
                onClick={() => {
                  setUnreadOnly(value)
                  setPage(1)
                }}
              >
                {label}
                {value && unread > 0 && (
                  <span className="rounded-sm bg-muted px-1.5 text-2xs font-semibold">
                    {unread}
                  </span>
                )}
              </Button>
            ))}
          </div>
        </ListToolbar>
        <div className="px-5 py-4 empty:hidden">
          <ListState
            loading={list.isPending}
            empty={list.data?.data.length === 0}
            error={list.error}
            emptyText={
              unreadOnly ? "No unread notifications." : "No notifications yet."
            }
          />
        </div>
        {list.data && list.data.data.length > 0 && (
          <ul className="divide-y divide-muted">
            {list.data?.data.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex items-start gap-3 px-5 py-3.5",
                  !item.readAt && "bg-subtle"
                )}
              >
                <span
                  aria-hidden
                  className={
                    item.readAt
                      ? "mt-1.5 size-2 shrink-0 rounded-full"
                      : "mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                  }
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{item.title}</span>
                    <Badge variant="neutral">{item.type}</Badge>
                    {!item.readAt && <span className="sr-only">Unread</span>}
                  </div>
                  <p className="text-sm whitespace-pre-line text-muted-foreground">
                    {item.body}
                  </p>
                  <time
                    dateTime={item.createdAt}
                    className="text-xs text-muted-foreground"
                  >
                    {new Date(item.createdAt).toLocaleString()}
                  </time>
                </div>
                {!item.readAt && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={read.isPending}
                    onClick={() => read.mutate(item.id)}
                  >
                    Mark read
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}

        <Pagination
          page={page}
          totalPages={list.data?.meta.totalPages ?? 1}
          total={list.data?.meta.total}
          onPageChange={setPage}
          pageSize={limit}
          onPageSizeChange={(size) => {
            setLimit(size)
            setPage(1)
          }}
        />
      </ListCard>
    </>
  )
}
