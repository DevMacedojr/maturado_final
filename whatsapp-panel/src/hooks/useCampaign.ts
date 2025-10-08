import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import ApiService from '@/services/api'
import { useCampaignStore } from '@/store/campaignStore'
import { StartCampaignPayload } from '@/types'

export function useCampaign(type: 'maturador' | 'disparador') {
  const { 
    currentCampaign, 
    phoneNumbers, 
    messages, 
    settings,
    setCurrentCampaign 
  } = useCampaignStore()

  const startMutation = useMutation({
    mutationFn: async (scheduleAt?: Date) => {
      const campaignId = `${type}-${Date.now()}`
      const payload: StartCampaignPayload = {
        campaignId,
        numbers: phoneNumbers.map(n => n.number),
        messages: messages.map(m => m.content),
        settings,
        ...(scheduleAt && { scheduleAt: scheduleAt.toISOString() }),
      }

      if (type === 'maturador') {
        return ApiService.startMaturador(payload)
      } else {
        return ApiService.startDisparador(payload)
      }
    },
    onSuccess: (_, scheduleAt) => {
      const campaignId = `${type}-${Date.now()}`
      setCurrentCampaign({
        id: campaignId,
        name: `Campanha ${type}`,
        type,
        status: scheduleAt ? 'idle' : 'running',
        createdAt: new Date(),
        ...(scheduleAt && { scheduledAt: scheduleAt }),
      })
      
      if (scheduleAt) {
        toast.success(`Campanha agendada para ${scheduleAt.toLocaleString('pt-BR')}`)
      } else {
        toast.success('Campanha iniciada com sucesso')
      }
    },
    onError: (error: Error) => {
      toast.error(`Erro ao iniciar campanha: ${error.message}`)
    },
  })

  const pauseMutation = useMutation({
    mutationFn: async () => {
      if (!currentCampaign) throw new Error('Nenhuma campanha ativa')
      
      const payload = { campaignId: currentCampaign.id }
      if (type === 'maturador') {
        return ApiService.pauseMaturador(payload)
      } else {
        return ApiService.pauseDisparador(payload)
      }
    },
    onSuccess: () => {
      if (currentCampaign) {
        setCurrentCampaign({ ...currentCampaign, status: 'paused' })
      }
      toast.success('Campanha pausada')
    },
    onError: (error: Error) => {
      toast.error(`Erro ao pausar campanha: ${error.message}`)
    },
  })

  const stopMutation = useMutation({
    mutationFn: async () => {
      if (!currentCampaign) throw new Error('Nenhuma campanha ativa')
      
      const payload = { campaignId: currentCampaign.id }
      if (type === 'maturador') {
        return ApiService.stopMaturador(payload)
      } else {
        return ApiService.stopDisparador(payload)
      }
    },
    onSuccess: () => {
      if (currentCampaign) {
        setCurrentCampaign({ ...currentCampaign, status: 'stopped' })
      }
      toast.success('Campanha parada')
    },
    onError: (error: Error) => {
      toast.error(`Erro ao parar campanha: ${error.message}`)
    },
  })

  const logsQuery = useQuery({
    queryKey: ['campaign-logs', currentCampaign?.id],
    queryFn: () => {
      if (!currentCampaign) return []
      return ApiService.getCampaignLogs(currentCampaign.id)
    },
    enabled: !!currentCampaign,
    refetchInterval: 5000, // Refetch every 5 seconds
  })

  return {
    start: startMutation.mutate,
    pause: pauseMutation.mutate,
    stop: stopMutation.mutate,
    isStarting: startMutation.isPending,
    isPausing: pauseMutation.isPending,
    isStopping: stopMutation.isPending,
    logs: logsQuery.data || [],
  }
}
