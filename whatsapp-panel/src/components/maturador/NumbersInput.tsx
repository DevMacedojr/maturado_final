import { useState, useRef } from 'react'
import { Upload, X, Check, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import { PhoneNumber } from '@/types'
import { useCampaignStore } from '@/store/campaignStore'

export default function NumbersInput() {
  const [textInput, setTextInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { phoneNumbers, setPhoneNumbers, removePhoneNumber } = useCampaignStore()

  const validatePhoneNumber = (number: string): boolean => {
    // Basic validation: starts with + and has at least 10 digits
    const cleaned = number.replace(/\s+/g, '')
    return /^\+?\d{10,15}$/.test(cleaned)
  }

  const parseNumbers = (text: string): string[] => {
    // Split by newline or comma
    return text
      .split(/[\n,]/)
      .map(n => n.trim())
      .filter(n => n.length > 0)
  }

  const handleTextInput = () => {
    const numbers = parseNumbers(textInput)
    const validNumbers: PhoneNumber[] = []
    const invalidNumbers: string[] = []

    numbers.forEach((num, index) => {
      if (validatePhoneNumber(num)) {
        validNumbers.push({
          id: `${Date.now()}-${index}`,
          number: num,
          status: 'pending',
        })
      } else {
        invalidNumbers.push(num)
      }
    })

    if (validNumbers.length > 0) {
      setPhoneNumbers([...phoneNumbers, ...validNumbers])
      toast.success(`${validNumbers.length} números adicionados`)
      setTextInput('')
    }

    if (invalidNumbers.length > 0) {
      toast.error(`${invalidNumbers.length} números inválidos foram ignorados`)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const numbers = parseNumbers(text)
      const validNumbers: PhoneNumber[] = []

      numbers.forEach((num, index) => {
        if (validatePhoneNumber(num)) {
          validNumbers.push({
            id: `${Date.now()}-${index}`,
            number: num,
            status: 'pending',
          })
        }
      })

      if (validNumbers.length > 0) {
        setPhoneNumbers([...phoneNumbers, ...validNumbers])
        toast.success(`${validNumbers.length} números importados do arquivo`)
      } else {
        toast.error('Nenhum número válido encontrado no arquivo')
      }
    } catch (error) {
      toast.error('Erro ao ler o arquivo')
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeDuplicates = () => {
    const uniqueNumbers = phoneNumbers.filter((num, index, self) =>
      index === self.findIndex((n) => n.number === num.number)
    )
    setPhoneNumbers(uniqueNumbers)
    toast.success(`${phoneNumbers.length - uniqueNumbers.length} duplicatas removidas`)
  }

  const clearAll = () => {
    setPhoneNumbers([])
    toast.success('Todos os números foram removidos')
  }

  const getStatusIcon = (status: PhoneNumber['status']) => {
    switch (status) {
      case 'sent':
        return <Check className="h-3 w-3 text-green-500" />
      case 'failed':
        return <AlertCircle className="h-3 w-3 text-red-500" />
      default:
        return null
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Números de Telefone</CardTitle>
        <CardDescription>
          Importe números de um arquivo ou cole/digite manualmente
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1"
          >
            <Upload className="h-4 w-4 mr-2" />
            Anexar Arquivo
          </Button>
          <Button
            variant="outline"
            onClick={removeDuplicates}
            disabled={phoneNumbers.length === 0}
          >
            Remover Duplicatas
          </Button>
          <Button
            variant="outline"
            onClick={clearAll}
            disabled={phoneNumbers.length === 0}
          >
            Limpar Tudo
          </Button>
        </div>

        <div className="space-y-2">
          <Textarea
            placeholder="Cole ou digite números (um por linha ou separados por vírgula)&#10;Exemplo: +5511999999999"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            rows={4}
          />
          <Button onClick={handleTextInput} disabled={!textInput.trim()}>
            Adicionar Números
          </Button>
        </div>

        {phoneNumbers.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                Total: {phoneNumbers.length} números
              </span>
              <div className="flex gap-2">
                <Badge variant="outline">
                  Pendentes: {phoneNumbers.filter(n => n.status === 'pending').length}
                </Badge>
                <Badge variant="outline" className="border-green-500 text-green-500">
                  Enviados: {phoneNumbers.filter(n => n.status === 'sent').length}
                </Badge>
                <Badge variant="outline" className="border-red-500 text-red-500">
                  Falhas: {phoneNumbers.filter(n => n.status === 'failed').length}
                </Badge>
              </div>
            </div>

            <ScrollArea className="h-[200px] border rounded-md p-2">
              <div className="space-y-1">
                {phoneNumbers.map((num) => (
                  <div
                    key={num.id}
                    className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {getStatusIcon(num.status)}
                      <span className="text-sm font-mono">{num.number}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removePhoneNumber(num.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
