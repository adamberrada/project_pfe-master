"use client"

import { useEffect, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { FileText, HelpCircle, ImageIcon, Plus, Settings, Trash2, Upload } from "lucide-react"
import { platformApi, type LegalType, type PlatformConfig } from "@/lib/api"
import { getMaintenance, setMaintenance } from "@/lib/maintenance"
import { getBranding, setBrandingLogo, setBrandingName } from "@/lib/branding"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const LEGAL_PAGES: { type: LegalType; title: string; description: string }[] = [
  { type: "about", title: "À propos", description: "Présentation de la plateforme." },
  { type: "privacy", title: "Politique de confidentialité", description: "Gestion des données personnelles." },
  { type: "terms", title: "Conditions générales", description: "Conditions d'utilisation du service." },
]

function LegalEditor({ type, title, description }: { type: LegalType; title: string; description: string }) {
  const { data, isLoading, mutate } = useSWR(`legal-${type}`, () => platformApi.getLegal(type))
  const [content, setContent] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (data) setContent(data.content)
  }, [data])

  async function save() {
    setBusy(true)
    try {
      await platformApi.updateLegal({ type, content })
      toast.success(`${title} enregistrée`)
      mutate()
    } catch {
      toast.error("Enregistrement impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <Spinner className="size-5 text-primary" />
        ) : (
          <>
            <Textarea rows={6} value={content} onChange={(e) => setContent(e.target.value)} placeholder={`Contenu de la page "${title}"...`} />
            <Button size="sm" onClick={save} disabled={busy}>
              {busy && <Spinner className="size-4" />} Enregistrer
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default function AdminPlatformPage() {
  const faq = useSWR("admin-faq", () => platformApi.getFaq())
  const config = useSWR("admin-config", () => platformApi.getConfig())

  const [question, setQuestion] = useState("")
  const [answer, setAnswer] = useState("")
  const [localConfig, setLocalConfig] = useState<PlatformConfig | null>(null)
  const [logo, setLogo] = useState<string | null>(null)

  const cfg = localConfig ?? config.data ?? null

  // Load the persisted logo on mount.
  useEffect(() => {
    setLogo(getBranding().logo)
  }, [])

  function onLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner un fichier image")
      return
    }
    if (file.size > 1024 * 1024) {
      toast.error("Image trop volumineuse (max 1 Mo)")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setLogo(dataUrl)
      setBrandingLogo(dataUrl)
      toast.success("Logo mis à jour")
    }
    reader.readAsDataURL(file)
  }

  function removeLogo() {
    setLogo(null)
    setBrandingLogo(null)
    toast.success("Logo supprimé")
  }

  // Reflect the persisted maintenance flag once the config has loaded.
  useEffect(() => {
    if (config.data && !localConfig) {
      setLocalConfig({ ...config.data, maintenanceMode: getMaintenance() })
    }
  }, [config.data, localConfig])

  async function addFaq(e: React.FormEvent) {
    e.preventDefault()
    if (!question.trim() || !answer.trim()) return
    await platformApi.createFaq({ question, answer })
    toast.success("FAQ ajoutée")
    setQuestion("")
    setAnswer("")
    faq.mutate()
  }

  async function deleteFaq(id: string) {
    await platformApi.deleteFaq(id)
    toast.success("FAQ supprimée")
    faq.mutate()
  }

  async function saveConfig() {
    if (!cfg) return
    await platformApi.updateConfig(cfg)
    setMaintenance(cfg.maintenanceMode)
    setBrandingName(cfg.siteName)
    toast.success(
      cfg.maintenanceMode
        ? "Mode maintenance activé : apprenants et enseignants bloqués"
        : "Configuration enregistrée",
    )
    config.mutate()
  }

  function updateCfg(patch: Partial<PlatformConfig>) {
    setLocalConfig({ ...(cfg as PlatformConfig), ...patch })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Gestion de la plateforme" description="Paramètres, FAQ et pages informatives." />

      <Tabs defaultValue="settings">
        <TabsList className="flex-wrap">
          <TabsTrigger value="settings"><Settings className="size-4" /> Paramètres</TabsTrigger>
          <TabsTrigger value="faq"><HelpCircle className="size-4" /> FAQ</TabsTrigger>
          <TabsTrigger value="pages"><FileText className="size-4" /> Pages informatives</TabsTrigger>
        </TabsList>

        {/* Paramètres généraux */}
        <TabsContent value="settings" className="mt-4">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Paramètres généraux</CardTitle>
              <CardDescription>Nom du site, contact et mode maintenance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {!cfg ? (
                <Spinner className="size-5 text-primary" />
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label>Logo du site</Label>
                    <div className="flex items-center gap-4 rounded-lg border border-border p-3">
                      {logo ? (
                        <img src={logo || "/placeholder.svg"} alt="Logo actuel" className="size-14 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <ImageIcon className="size-6" />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col gap-2">
                        <p className="text-xs text-muted-foreground">PNG, JPG ou SVG. Taille max 1 Mo.</p>
                        <div className="flex flex-wrap gap-2">
                          <Button asChild size="sm" variant="outline">
                            <label className="cursor-pointer">
                              <Upload className="size-4" />
                              {logo ? "Changer le logo" : "Importer un logo"}
                              <input type="file" accept="image/*" className="sr-only" onChange={onLogoChange} />
                            </label>
                          </Button>
                          {logo && (
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={removeLogo}>
                              <Trash2 className="size-4" />
                              Supprimer
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="site">Nom du site</Label>
                    <Input id="site" value={cfg.siteName} onChange={(e) => updateCfg({ siteName: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="support">Email de support</Label>
                    <Input id="support" type="email" value={cfg.supportEmail} onChange={(e) => updateCfg({ supportEmail: e.target.value })} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium">Mode maintenance</p>
                      <p className="text-xs text-muted-foreground">
                        Bloque l&apos;accès aux apprenants et enseignants. Les administrateurs gardent l&apos;accès.
                      </p>
                    </div>
                    <Switch checked={cfg.maintenanceMode} onCheckedChange={(v) => updateCfg({ maintenanceMode: v })} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium">Inscriptions ouvertes</p>
                      <p className="text-xs text-muted-foreground">Autorise la création de nouveaux comptes.</p>
                    </div>
                    <Switch checked={cfg.allowRegistration} onCheckedChange={(v) => updateCfg({ allowRegistration: v })} />
                  </div>
                  <Button onClick={saveConfig}>Enregistrer</Button>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* FAQ */}
        <TabsContent value="faq" className="mt-4">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>FAQ</CardTitle>
              <CardDescription>Gérez les questions fréquentes affichées publiquement.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={addFaq} className="space-y-3 rounded-lg border border-border p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="q">Question</Label>
                  <Input id="q" value={question} onChange={(e) => setQuestion(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="a">Réponse</Label>
                  <Textarea id="a" value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} />
                </div>
                <Button type="submit" size="sm">
                  <Plus className="size-4" />
                  Ajouter
                </Button>
              </form>

              {faq.isLoading ? (
                <Spinner className="size-5 text-primary" />
              ) : (
                <ul className="divide-y divide-border">
                  {faq.data?.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-medium">{item.question}</p>
                        <p className="text-xs text-muted-foreground">{item.answer}</p>
                      </div>
                      <Button size="icon" variant="ghost" className="shrink-0 text-destructive" onClick={() => deleteFaq(item.id)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pages informatives / légales */}
        <TabsContent value="pages" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {LEGAL_PAGES.map((p) => (
              <LegalEditor key={p.type} type={p.type} title={p.title} description={p.description} />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
