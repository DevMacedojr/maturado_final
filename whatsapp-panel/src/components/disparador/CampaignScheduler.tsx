import { useState } from 'react'
import { Calendar, Clock } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface CampaignSchedulerProps {
  onScheduleChange: (scheduleAt?: Date) => void
}

export default function CampaignScheduler({ onScheduleChange }: CampaignSchedulerProps) {
  const [scheduleType, setScheduleType] = useState<'now' | 'scheduled'>('now')
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('')

  const handleScheduleTypeChange = (value: string) => {
    setScheduleType(value as 'now' | 'scheduled')
    if (value === 'now') {
      onScheduleChange(undefined)
    }
  }

  const handleDateTimeChange = () => {
    if (scheduleDate && scheduleTime) {
      const datetime = new Date(`${scheduleDate}T${scheduleTime}`)
      onScheduleChange(datetime)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agendamento</CardTitle>
        <CardDescription>
          Escolha quando a campanha deve ser executada
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RadioGroup value={scheduleType} onValueChange={handleScheduleTypeChange}>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="now" id="now" />
            <Label htmlFor="now" className="cursor-pointer">
              Enviar agora
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="scheduled" id="scheduled" />
            <Label htmlFor="scheduled" className="cursor-pointer">
              Agendar para data/hora específica
            </Label>
          </div>
        </RadioGroup>

        {scheduleType === 'scheduled' && (
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="date">Data</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date"
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => {
                      setScheduleDate(e.target.value)
                      handleDateTimeChange()
                    }}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Hora</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="time"
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => {
                      setScheduleTime(e.target.value)
                      handleDateTimeChange()
                    }}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
            {scheduleDate && scheduleTime && (
              <div className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                Agendado para: {new Date(`${scheduleDate}T${scheduleTime}`).toLocaleString('pt-BR')}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
