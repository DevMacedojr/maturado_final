import { useState } from 'react'
import { Plus, Trash2, GripVertical, Edit } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Message } from '@/types'
import { useCampaignStore } from '@/store/campaignStore'

export default function MessagesList() {
  const { messages, addMessage, removeMessage, reorderMessages } = useCampaignStore()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [currentMessage, setCurrentMessage] = useState<Message | null>(null)
  const [messageText, setMessageText] = useState('')
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const handleSaveMessage = () => {
    if (!messageText.trim()) {
      toast.error('A mensagem não pode estar vazia')
      return
    }

    if (currentMessage) {
      // Edit existing message
      const updatedMessages = messages.map(m =>
        m.id === currentMessage.id ? { ...m, content: messageText } : m
      )
      reorderMessages(updatedMessages)
      toast.success('Mensagem atualizada')
    } else {
      // Add new message
      const newMessage: Message = {
        id: `${Date.now()}`,
        content: messageText,
        order: messages.length,
      }
      addMessage(newMessage)
      toast.success('Mensagem adicionada')
    }

    setMessageText('')
    setCurrentMessage(null)
    setIsDialogOpen(false)
  }

  const handleEdit = (message: Message) => {
    setCurrentMessage(message)
    setMessageText(message.content)
    setIsDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    removeMessage(id)
    toast.success('Mensagem removida')
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newMessages = [...messages]
    const draggedMessage = newMessages[draggedIndex]
    newMessages.splice(draggedIndex, 1)
    newMessages.splice(index, 0, draggedMessage)

    // Update order
    const reordered = newMessages.map((m, i) => ({ ...m, order: i }))
    reorderMessages(reordered)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Mensagens</CardTitle>
              <CardDescription>
                Adicione múltiplas mensagens e reordene arrastando
              </CardDescription>
            </div>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Mensagem
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {messages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma mensagem adicionada ainda
            </div>
          ) : (
            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {messages
                  .sort((a, b) => a.order - b.order)
                  .map((message, index) => (
                    <div
                      key={message.id}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragEnd={handleDragEnd}
                      className="flex items-start gap-2 p-3 border rounded-lg bg-card hover:bg-muted transition-colors cursor-move"
                    >
                      <GripVertical className="h-5 w-5 text-muted-foreground mt-1 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-muted-foreground">
                            Mensagem {index + 1}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(message)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(message.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {currentMessage ? 'Editar Mensagem' : 'Nova Mensagem'}
            </DialogTitle>
            <DialogDescription>
              Use placeholders como {'{nome}'} para personalização
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Digite sua mensagem aqui..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={6}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveMessage}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
