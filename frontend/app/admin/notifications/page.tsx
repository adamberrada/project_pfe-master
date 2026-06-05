"use client"

import { Megaphone, Inbox } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NotificationBroadcast } from "@/components/admin/notification-broadcast"
import { NotificationsView } from "@/components/notifications-view"

export default function AdminNotificationsPage() {
  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Diffusez des messages aux apprenants, enseignants, sous-admins ou à tous."
      />
      <Tabs defaultValue="broadcast">
        <TabsList className="mb-6">
          <TabsTrigger value="broadcast">
            <Megaphone className="size-4" />
            Diffusion
          </TabsTrigger>
          <TabsTrigger value="inbox">
            <Inbox className="size-4" />
            Mes notifications
          </TabsTrigger>
        </TabsList>
        <TabsContent value="broadcast">
          <NotificationBroadcast />
        </TabsContent>
        <TabsContent value="inbox">
          <NotificationsView showPreferences={false} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
