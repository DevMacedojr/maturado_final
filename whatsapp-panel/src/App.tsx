import { useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Toaster } from '@/components/ui/sonner'
import TopBar from '@/components/layout/TopBar'
import MaturadorView from '@/components/views/MaturadorView'
import DisparadorView from '@/components/views/DisparadorView'
import { wsService } from '@/services/websocket'
import { useCampaignStore } from '@/store/campaignStore'
import './App.css'

function App() {
  const { setIsConnected, addLog, setStats } = useCampaignStore()

  useEffect(() => {
    // Connect to WebSocket
    wsService.connect()

    // Handle WebSocket messages
    const unsubscribe = wsService.onMessage((message) => {
      switch (message.type) {
        case 'status':
          setIsConnected(message.data.connected)
          break
        case 'log':
          addLog(message.data)
          break
        case 'stats':
          setStats(message.data)
          break
      }
    })

    // Cleanup on unmount
    return () => {
      unsubscribe()
      wsService.disconnect()
    }
  }, [setIsConnected, addLog, setStats])

  return (
    <div className="min-h-screen bg-background">
      <TopBar />
      
      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="maturador" className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="maturador">Maturador</TabsTrigger>
            <TabsTrigger value="disparador">Disparador</TabsTrigger>
          </TabsList>
          
          <TabsContent value="maturador">
            <MaturadorView />
          </TabsContent>
          
          <TabsContent value="disparador">
            <DisparadorView />
          </TabsContent>
        </Tabs>
      </main>

      <Toaster />
    </div>
  )
}

export default App
