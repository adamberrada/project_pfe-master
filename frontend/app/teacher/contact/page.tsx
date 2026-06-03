"use client"

import { useAuth } from "@/components/auth-provider"
import { ContactForm } from "@/components/contact-form"
import { PageHeader } from "@/components/page-header"
import { MessageSquare } from "lucide-react"

export default function TeacherContactPage() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <PageHeader title="Contact" description="Envoyez un message à l'équipe de support." />
      <div className="mx-auto max-w-2xl">
        <ContactForm defaultName={user?.name} defaultEmail={user?.email} />
      </div>
    </div>
  )
}
