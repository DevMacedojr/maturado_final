import { useState } from 'react'
import { Download, Filter } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCampaignStore } from '@/store/campaignStore'
import { FilterType } from '@/types'
import ApiService from '@/services/api'
import { toast } from 'sonner'

export default function RealTimeLogs() {
  const { logs, currentCampaign } = useCampaignStore()
  const [filter, setFilter] = useState<FilterType>('all')

  const filteredLogs = logs.filter(log => {
    if (filter === 'all') return true
    return log.status === filter
  })

  const handleExport = () => {
    if (!currentCampaign) {
      toast.error('Nenhuma campanha ativa')
      return
    }

    const url = ApiService.getExportLogsUrl(currentCampaign.id)
    window.open(url, '_blank')
    toast.success('Exportando logs...')
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500">Sucesso</Badge>
      case 'failed':
        return <Badge className="bg-red-500">Falha</Badge>
      case 'pending':
        return <Badge className="bg-yellow-500">Pendente</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Logs em Tempo Real</CardTitle>
            <CardDescription>
              Acompanhe o status de cada envio
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Select value={filter} onValueChange={(value) => setFilter(value as FilterType)}>
              <SelectTrigger className="w-[150px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="success">Sucesso</SelectItem>
                <SelectItem value="failed">Falha</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Nenhum log disponível
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="space-y-2">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted transition-colors"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      {getStatusBadge(log.status)}
                      <span className="text-sm font-mono">{log.phoneNumber}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(log.timestamp).toLocaleString('pt-BR')}
                    </div>
                    {log.message && (
                      <p className="text-sm">{log.message}</p>
                    )}
                    {log.error && (
                      <p className="text-sm text-red-500">{log.error}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}
