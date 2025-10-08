import { useState } from 'react'
import { Save, Folder, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import { useCampaignStore } from '@/store/campaignStore'

interface Template {
  id: string
  name: string
  messages: string[]
  createdAt: Date
}

export default function TemplateManager() {
  const { messages, setMessages } = useCampaignStore()
  const [templates, setTemplates] = useState<Template[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      toast.error('Digite um nome para o template')
      return
    }

    if (messages.length === 0) {
      toast.error('Adicione mensagens antes de salvar o template')
      return
    }

    const newTemplate: Template = {
      id: `${Date.now()}`,
      name: templateName,
      messages: messages.map(m => m.content),
      createdAt: new Date(),
    }

    setTemplates([...templates, newTemplate])
    setTemplateName('')
    setIsDialogOpen(false)
    toast.success('Template salvo com sucesso')
  }

  const handleLoadTemplate = (templateId: string) => {
    const template = templates.find(t => t.id === templateId)
    if (!template) return

    const loadedMessages = template.messages.map((content, index) => ({
      id: `${Date.now()}-${index}`,
      content,
      order: index,
    }))

    setMessages(loadedMessages)
    toast.success(`Template "${template.name}" carregado`)
  }

  const handleDeleteTemplate = (templateId: string) => {
    setTemplates(templates.filter(t => t.id !== templateId))
    if (selectedTemplate === templateId) {
      setSelectedTemplate('')
    }
    toast.success('Template removido')
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Templates</CardTitle>
          <CardDescription>
            Salve e reutilize conjuntos de mensagens
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(true)}
              disabled={messages.length === 0}
              className="flex-1"
            >
              <Save className="h-4 w-4 mr-2" />
              Salvar como Template
            </Button>
          </div>

          {templates.length > 0 && (
            <div className="space-y-2">
              <Label>Carregar Template</Label>
              <div className="flex gap-2">
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger className="flex-1">
                    <Folder className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Selecione um template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  onClick={() => handleLoadTemplate(selectedTemplate)}
                  disabled={!selectedTemplate}
                >
                  Carregar
                </Button>
              </div>

              <ScrollArea className="h-[150px] border rounded-md p-2 mt-2">
                <div className="space-y-2">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium">{template.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {template.messages.length} mensagens
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteTemplate(template.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Salvar Template</DialogTitle>
            <DialogDescription>
              Dê um nome para este conjunto de mensagens
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="template-name">Nome do Template</Label>
              <Input
                id="template-name"
                placeholder="Ex: Campanha de Boas-vindas"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
              />
            </div>
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-xs font-medium mb-2">
                Este template incluirá {messages.length} mensagens
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveTemplate}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
