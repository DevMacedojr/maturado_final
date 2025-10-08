import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useCampaignStore } from '@/store/campaignStore'
import { Clock, Users, MessageSquare, Settings } from 'lucide-react'

interface CampaignSummaryProps {
  scheduleAt?: Date
}

export default function CampaignSummary({ scheduleAt }: CampaignSummaryProps) {
  const { phoneNumbers, messages, settings } = useCampaignStore()

  const estimatedDuration = phoneNumbers.length * settings.intervalMs / 1000 / 60 // in minutes

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumo da Campanha</CardTitle>
        <CardDescription>
          Visão geral antes de iniciar
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Números</span>
            </div>
            <Badge variant="secondary">{phoneNumbers.length}</Badge>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Mensagens</span>
            </div>
            <Badge variant="secondary">{messages.length}</Badge>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Intervalo</span>
            </div>
            <Badge variant="secondary">{settings.intervalMs}ms</Badge>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Duração estimada</span>
            </div>
            <Badge variant="secondary">
              {estimatedDuration < 60 
                ? `${Math.ceil(estimatedDuration)} min` 
                : `${(estimatedDuration / 60).toFixed(1)} h`}
            </Badge>
          </div>

          {scheduleAt && (
            <>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Agendado para</span>
                </div>
                <Badge className="bg-blue-500">
                  {scheduleAt.toLocaleString('pt-BR')}
                </Badge>
              </div>
            </>
          )}
        </div>

        <div className="bg-muted p-3 rounded-lg space-y-2">
          <p className="text-xs font-medium">Mensagens a serem enviadas:</p>
          <div className="space-y-1">
            {messages.slice(0, 3).map((msg, index) => (
              <p key={msg.id} className="text-xs text-muted-foreground truncate">
                {index + 1}. {msg.content.substring(0, 50)}...
              </p>
            ))}
            {messages.length > 3 && (
              <p className="text-xs text-muted-foreground">
                +{messages.length - 3} mensagens adicionais
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
