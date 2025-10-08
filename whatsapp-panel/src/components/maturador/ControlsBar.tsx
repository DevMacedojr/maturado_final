import { Play, Pause, Square, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { useCampaignStore } from '@/store/campaignStore'
import ApiService from '@/services/api'

interface ControlsBarProps {
  type: 'maturador' | 'disparador'
}

export default function ControlsBar({ type }: ControlsBarProps) {
  const { currentCampaign, phoneNumbers, messages, settings, setCurrentCampaign } = useCampaignStore()

  const isRunning = currentCampaign?.status === 'running'
  const isPaused = currentCampaign?.status === 'paused'
  const canStart = phoneNumbers.length > 0 && messages.length > 0 && !isRunning

  const handleStart = async () => {
    if (!canStart) {
      toast.error('Adicione números e mensagens antes de iniciar')
      return
    }

    try {
      const campaignId = `${type}-${Date.now()}`
      const payload = {
        campaignId,
        numbers: phoneNumbers.map(n => n.number),
        messages: messages.map(m => m.content),
        settings,
      }

      if (type === 'maturador') {
        await ApiService.startMaturador(payload)
      } else {
        await ApiService.startDisparador(payload)
      }

      setCurrentCampaign({
        id: campaignId,
        name: `Campanha ${type}`,
        type,
        status: 'running',
        createdAt: new Date(),
      })

      toast.success('Campanha iniciada com sucesso')
    } catch (error) {
      toast.error('Erro ao iniciar campanha: ' + (error as Error).message)
    }
  }

  const handlePause = async () => {
    if (!currentCampaign) return

    try {
      const payload = { campaignId: currentCampaign.id }
      
      if (type === 'maturador') {
        await ApiService.pauseMaturador(payload)
      } else {
        await ApiService.pauseDisparador(payload)
      }

      setCurrentCampaign({ ...currentCampaign, status: 'paused' })
      toast.success('Campanha pausada')
    } catch (error) {
      toast.error('Erro ao pausar campanha: ' + (error as Error).message)
    }
  }

  const handleStop = async () => {
    if (!currentCampaign) return

    try {
      const payload = { campaignId: currentCampaign.id }
      
      if (type === 'maturador') {
        await ApiService.stopMaturador(payload)
      } else {
        await ApiService.stopDisparador(payload)
      }

      setCurrentCampaign({ ...currentCampaign, status: 'stopped' })
      toast.success('Campanha parada')
    } catch (error) {
      toast.error('Erro ao parar campanha: ' + (error as Error).message)
    }
  }

  const handleOpenWhatsApp = () => {
    window.open('https://web.whatsapp.com', '_blank')
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleStart}
            disabled={!canStart || isRunning}
            className="flex-1 min-w-[120px]"
          >
            <Play className="h-4 w-4 mr-2" />
            Iniciar
          </Button>

          <Button
            onClick={handlePause}
            disabled={!isRunning}
            variant="outline"
            className="flex-1 min-w-[120px]"
          >
            <Pause className="h-4 w-4 mr-2" />
            Pausar
          </Button>

          <Button
            onClick={handleStop}
            disabled={!isRunning && !isPaused}
            variant="outline"
            className="flex-1 min-w-[120px]"
          >
            <Square className="h-4 w-4 mr-2" />
            Parar
          </Button>

          <Button
            onClick={handleOpenWhatsApp}
            variant="secondary"
            className="flex-1 min-w-[120px]"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Abrir WhatsApp Web
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
