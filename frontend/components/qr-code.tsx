"use client"

import { QRCodeSVG } from "qrcode.react"
import { useEffect, useState } from "react"
import { Download, QrCode } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface QrCodeButtonProps {
  url?: string
  title?: string
  description?: string
}

export function QrCodeButton({ url, title = "Accès rapide", description = "Scannez pour ouvrir la plateforme" }: QrCodeButtonProps) {
  const [open, setOpen] = useState(false)
  const siteUrl = url ?? (typeof window !== "undefined" ? window.location.origin : "")

  const handleDownload = () => {
    const svg = document.getElementById("qr-code-svg") as SVGElement | null
    if (!svg) return
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    const img = new Image()
    img.onload = () => {
      canvas.width = img.width * 2
      canvas.height = img.height * 2
      ctx?.scale(2, 2)
      ctx?.drawImage(img, 0, 0)
      const a = document.createElement("a")
      a.download = "qr-code.png"
      a.href = canvas.toDataURL("image/png")
      a.click()
    }
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)))
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <QrCode className="size-4" />
          QR Code
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="rounded-xl border bg-white p-4">
            <QRCodeSVG id="qr-code-svg" value={siteUrl} size={200} level="M" />
          </div>
          <p className="text-center text-xs text-muted-foreground break-all">{siteUrl}</p>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleDownload}>
            <Download className="size-4" />
            Télécharger
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function QrCodeCard({ url, title = "Accès rapide", description = "Scannez ce QR code pour ouvrir la plateforme sur votre appareil" }: QrCodeButtonProps) {
  const siteUrl = url ?? (typeof window !== "undefined" ? window.location.origin : "")
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  return (
    <Card className="border-white/10 bg-black/30 shadow-lg shadow-black/20 backdrop-blur-sm transition-all duration-300 hover:border-violet-500/30 hover:shadow-violet-500/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-white/90">
          <QrCode className="size-4 text-violet-400" />
          {title}
        </CardTitle>
        <CardDescription className="text-white/40">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center pb-6">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          {mounted && <QRCodeSVG value={siteUrl} size={160} level="M" />}
        </div>
      </CardContent>
    </Card>
  )
}
