"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Mail, MessageSquare, Send } from "lucide-react"
import { platformApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Spinner } from "@/components/ui/spinner"

interface ContactFormProps {
  defaultName?: string
  defaultEmail?: string
}

export function ContactForm({ defaultName = "", defaultEmail = "" }: ContactFormProps) {
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) return
    setSending(true)
    try {
      await platformApi.sendContact({ name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() })
      setSent(true)
      toast.success("Message envoyé avec succès")
    } catch (err) {
      console.error("Contact send error:", err)
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'envoi du message")
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="size-5 text-primary" />
            Message envoyé
          </CardTitle>
          <CardDescription>
            Votre message a bien été transmis à l'équipe de support. Nous vous répondrons dans les plus brefs délais.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => setSent(false)}>
            Envoyer un autre message
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="size-5 text-primary" />
          Contacter le support
        </CardTitle>
        <CardDescription>
          Vous avez une question ou un problème ? Envoyez-nous un message, nous vous répondrons rapidement.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Nom complet</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Votre nom" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="votre@email.com" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">Sujet</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="Objet de votre message" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="Décrivez votre problème ou question..." rows={5} />
          </div>
          <Button type="submit" disabled={sending} className="w-full sm:w-auto">
            {sending ? <Spinner className="size-4" /> : <Send className="size-4" />}
            Envoyer
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
