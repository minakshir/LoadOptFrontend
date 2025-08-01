import { useTheme } from "next-themes"
import { Toaster as Sonner, toast } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:dark:bg-mahindra-darkGray group-[.toaster]:text-foreground group-[.toaster]:dark:text-white group-[.toaster]:border-border group-[.toaster]:dark:border-mahindra-red/30 group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground group-[.toast]:dark:text-white/80",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:dark:bg-mahindra-red",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:dark:bg-mahindra-darkGray/80 group-[.toast]:dark:text-white",
        },
      }}
      {...props}
    />
  )
}

export { Toaster, toast }
