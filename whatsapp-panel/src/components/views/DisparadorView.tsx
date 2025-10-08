import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, Checkbox } from 'lucide-react'
import { Checkbox as CheckboxUI } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import ControlsBar from '@/components/maturador/ControlsBar'
import NumbersInput from '@/components/maturador/NumbersInput'
import MessagesList from '@/components/maturador/MessagesList'
import SettingsPanel from '@/components/maturador/SettingsPanel'
import KPICards from '@/components/maturador/KPICards'
import ActivityChart from '@/components/maturador/ActivityChart'
import RealTimeLogs from '@/components/maturador/RealTimeLogs'
import CampaignScheduler from '@/components/disparador/CampaignScheduler'
import CampaignSummary from '@/components/disparador/CampaignSummary'
import TemplateManager from '@/components/disparador/TemplateManager'

export default function DisparadorView() {
  const [scheduleAt, setScheduleAt] = useState<Date | undefined>()
  const [consentChecked, setConsentChecked] = useState(false)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Disparador de Mensagens</h2>
        <p className="text-muted-foreground mt-2">
          Configure e execute campanhas de disparo em massa via WhatsApp Web
        </p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Aviso importante:</strong> Certifique-se de estar em conformidade com os termos de uso do WhatsApp. 
          Evite enviar mensagens não solicitadas e respeite as leis de proteção de dados (LGPD).
        </AlertDescription>
      </Alert>

      <div className="flex items-center space-x-2 p-4 border rounded-lg bg-card">
        <CheckboxUI
          id="consent"
          checked={consentChecked}
          onCheckedChange={(checked) => setConsentChecked(checked as boolean)}
        />
        <Label htmlFor="consent" className="text-sm cursor-pointer">
          Confirmo que tenho consentimento dos destinatários e estou em conformidade com os termos de uso do WhatsApp e LGPD
        </Label>
      </div>

      {consentChecked && (
        <>
          <ControlsBar type="disparador" />

          <KPICards />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <NumbersInput />
              <MessagesList />
            </div>
            <div className="space-y-6">
              <CampaignScheduler onScheduleChange={setScheduleAt} />
              <CampaignSummary scheduleAt={scheduleAt} />
              <TemplateManager />
              <SettingsPanel />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ActivityChart />
            <RealTimeLogs />
          </div>
        </>
      )}

      {!consentChecked && (
        <div className="text-center py-12 text-muted-foreground">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Marque a caixa de consentimento acima para continuar</p>
        </div>
      )}
    </div>
  )
}
