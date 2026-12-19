import { computed, onActivated, onDeactivated, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import auth from '@/plugins/auth'
import useUserStore from '@/store/modules/user'
import { getNbaSpotlights, getNbaStandings } from '@/api/dashboard'
import { buildHomeInsightSections } from './homeInsightSupport.js'

const REQUEST_OPTIONS = { silentError: true, timeout: 25000 }
const REFRESH_MS = 5 * 60 * 1000

export function useHomePage() {
  const router = useRouter()
  const user = useUserStore()
  const standings = ref({ status: 'loading' })
  const spotlights = ref({ status: 'loading' })
  const insightSections = computed(() => buildHomeInsightSections({
    standings: standings.value, spotlights: spotlights.value
  }))
  const canReadNba = computed(() => {
    void user.permissions
    return auth.hasPermi('dashboard:view')
  })
  let timer
  let generation = 0
  let fetching = false
  let lastAttempt = 0
  let active = true

  function handleCardAction(item) {
    if (item?.externalUrl) {
      window.open(item.externalUrl, '_blank', 'noopener,noreferrer')
    } else if (item?.routePath) {
      router.push({ path: item.routePath, query: item.query })
    }
  }

  async function refreshInsights() {
    if (!canReadNba.value || fetching) return
    const currentGeneration = generation
    fetching = true
    lastAttempt = Date.now()
    const today = new Date()
    const startYear = today.getMonth() >= 9 ? today.getFullYear() : today.getFullYear() - 1
    const season = `${startYear}-${String(startYear + 1).slice(-2)}`

    async function load(target, request) {
      try {
        const response = await request({ season }, REQUEST_OPTIONS)
        if (currentGeneration !== generation) return
        if (!response?.data || response.data.season !== season) throw new Error('赛季数据不匹配')
        const next = { ...response.data, status: 'ready' }
        const { updated_at: previousSync, ...previousData } = target.value
        const { updated_at: nextSync, ...nextData } = next
        if (JSON.stringify(previousData) !== JSON.stringify(nextData)) target.value = next
      } catch (error) {
        if (currentGeneration !== generation) return
        const forbidden = error?.response?.status === 403 || error?.code === 403
        if (forbidden || target.value.status !== 'ready') target.value = { status: forbidden ? 'forbidden' : 'error' }
      }
    }
    await Promise.all([load(standings, getNbaStandings), load(spotlights, getNbaSpotlights)])
    if (currentGeneration === generation) fetching = false
  }

  function startRefresh() {
    clearInterval(timer)
    timer = setInterval(() => {
      if (!document.hidden) refreshInsights()
    }, REFRESH_MS)
  }

  watch(canReadNba, (allowed) => {
    generation++
    fetching = false
    clearInterval(timer)
    if (allowed) {
      refreshInsights()
      if (active) startRefresh()
    } else {
      standings.value = { status: 'forbidden' }
      spotlights.value = { status: 'forbidden' }
    }
  }, { immediate: true })

  onActivated(() => {
    active = true
    if (!canReadNba.value) return
    if (Date.now() - lastAttempt >= REFRESH_MS) refreshInsights()
    startRefresh()
  })
  onDeactivated(() => { active = false; clearInterval(timer) })
  onUnmounted(() => { generation++; clearInterval(timer) })

  return { handleCardAction, insightSections, refreshInsights }
}
