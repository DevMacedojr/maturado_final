import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { useCampaignStore } from '@/store/campaignStore'

export default function ActivityChart() {
  const { logs } = useCampaignStore()

  // Group logs by time intervals (e.g., every minute)
  const chartData = logs.reduce((acc: any[], log) => {
    const time = new Date(log.timestamp).toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
    
    const existing = acc.find(item => item.time === time)
    if (existing) {
      existing.total++
      if (log.status === 'success') existing.success++
      if (log.status === 'failed') existing.failed++
    } else {
      acc.push({
        time,
        total: 1,
        success: log.status === 'success' ? 1 : 0,
        failed: log.status === 'failed' ? 1 : 0,
      })
    }
    
    return acc
  }, []).slice(-20) // Last 20 data points

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atividade de Envios</CardTitle>
        <CardDescription>
          Gráfico de envios ao longo do tempo
        </CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            Nenhum dado disponível
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="time" 
                className="text-xs"
                stroke="currentColor"
              />
              <YAxis 
                className="text-xs"
                stroke="currentColor"
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="total" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                name="Total"
              />
              <Line 
                type="monotone" 
                dataKey="success" 
                stroke="#10b981" 
                strokeWidth={2}
                name="Sucesso"
              />
              <Line 
                type="monotone" 
                dataKey="failed" 
                stroke="#ef4444" 
                strokeWidth={2}
                name="Falhas"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
