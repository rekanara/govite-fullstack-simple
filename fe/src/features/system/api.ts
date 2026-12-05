import {
  authedRequest,
} from "@/lib/authed-request"
import type {
  SystemStatus,
} from "@/contracts"

export const systemApi = {
  status: () => authedRequest<SystemStatus>("/system/status"),
}
