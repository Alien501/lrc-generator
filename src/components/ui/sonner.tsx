import { Icon } from "@/components/icons/Icon";
import { settings } from "@/models";
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = settings.use((s) => s.theme)

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <Icon name="check" className="size-4" />
        ),
        info: (
          <Icon name="info" className="size-4" />
        ),
        warning: (
          <Icon name="warning" className="size-4" />
        ),
        error: (
          <Icon name="close" className="size-4" />
        ),
        loading: (
          <Icon name="loading" className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
