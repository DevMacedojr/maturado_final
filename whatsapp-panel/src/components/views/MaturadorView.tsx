import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle } from 'lucide-react'
import ControlsBar from '@/components/maturador/ControlsBar'
import NumbersInput from '@/components/maturador/NumbersInput'
import MessagesList from '@/components/maturador/MessagesList'
import SettingsPanel from '@/components/maturador/SettingsPanel'
import KPICards from '@/components/maturador/KPICards'
import ActivityChart from '@/components/maturador/ActivityChart'
import RealTimeLogs from '@/components/maturador/RealTimeLogs'

export default function MaturadorView() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Maturador de Chips</h2>
        <p className="text-muted-foreground mt-2">
          Configure e execute campanhas de maturação de números via WhatsApp Web
        </p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Aviso importante:</strong> Certifique-se de estar em conformidade com os termos de uso do WhatsApp. 
          Evite enviar mensagens não solicitadas e respeite as leis de proteção de dados.
        </AlertDescription>
      </Alert>

      <ControlsBar type="maturador" />

      <KPICards />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <NumbersInput />
          <MessagesList />
        </div>
        <div className="space-y-6">
          <SettingsPanel />
          <ActivityChart />
        </div>
      </div>

      <RealTimeLogs />
    </div>
  )
}
