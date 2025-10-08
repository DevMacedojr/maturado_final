import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useCampaignStore } from '@/store/campaignStore'

export default function SettingsPanel() {
  const { settings, updateSettings } = useCampaignStore()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Configurações</CardTitle>
        <CardDescription>
          Ajuste o comportamento da campanha
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="interval">Intervalo entre envios (ms)</Label>
          <Input
            id="interval"
            type="number"
            min="1000"
            step="1000"
            value={settings.intervalMs}
            onChange={(e) => updateSettings({ intervalMs: parseInt(e.target.value) })}
          />
          <p className="text-xs text-muted-foreground">
            Tempo de espera entre cada envio (recomendado: 5000ms)
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="retries">Tentativas por número</Label>
          <Input
            id="retries"
            type="number"
            min="1"
            max="10"
            value={settings.retries}
            onChange={(e) => updateSettings({ retries: parseInt(e.target.value) })}
          />
          <p className="text-xs text-muted-foreground">
            Número de tentativas em caso de falha
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="ignore-duplicates">Ignorar duplicatas</Label>
            <p className="text-xs text-muted-foreground">
              Remover números duplicados automaticamente
            </p>
          </div>
          <Switch
            id="ignore-duplicates"
            checked={settings.ignoreDuplicates}
            onCheckedChange={(checked) => updateSettings({ ignoreDuplicates: checked })}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="use-verified">Usar apenas verificados</Label>
            <p className="text-xs text-muted-foreground">
              Enviar apenas para números já verificados
            </p>
          </div>
          <Switch
            id="use-verified"
            checked={settings.useVerifiedNumbers}
            onCheckedChange={(checked) => updateSettings({ useVerifiedNumbers: checked })}
          />
        </div>
      </CardContent>
    </Card>
  )
}
