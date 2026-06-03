import { PageHeader } from "@/components/page-header"
import { ContactsInbox } from "@/components/admin/contacts-inbox"

export default function AdminContactsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Messages de contact" description="Consultez et répondez aux demandes envoyées via le formulaire de contact." />
      <ContactsInbox />
    </div>
  )
}
