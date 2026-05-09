import { onMounted, onUnmounted, watch } from 'vue'
import { useNotificationStore, type DataChangedEvent } from '@/store/notificationStore'

interface RealtimeRefreshOptions {
  areas?: string[]
  intervalMs?: number
}

export function useRealtimeRefresh(
  refresh: () => Promise<void> | void,
  options: RealtimeRefreshOptions = {}
) {
  const notificationStore = useNotificationStore()
  const areas = options.areas ?? []
  const intervalMs = options.intervalMs ?? 30000
  let timer: ReturnType<typeof setInterval> | null = null
  let running = false

  const shouldRefresh = (event: DataChangedEvent | null) => {
    if (!event || areas.length === 0) return true
    return areas.includes(event.area) || event.area === 'all'
  }

  const run = async () => {
    if (running) return
    running = true
    try {
      await refresh()
    } finally {
      running = false
    }
  }

  const stopWatch = watch(
    () => notificationStore.state.dataChangeVersion,
    () => {
      if (shouldRefresh(notificationStore.state.lastDataChange)) run()
    }
  )

  const handleVisibility = () => {
    if (!document.hidden) run()
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', handleVisibility)
    timer = setInterval(run, intervalMs)
  })

  onUnmounted(() => {
    stopWatch()
    document.removeEventListener('visibilitychange', handleVisibility)
    if (timer) clearInterval(timer)
  })
}
