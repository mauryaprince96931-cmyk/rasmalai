import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-lg border border-[rgba(90,58,66,0.22)] bg-white px-2.5 py-2 text-base text-[#3d232a] transition-[border-color,box-shadow] outline-none placeholder:text-[#5a3a42]/45 focus-visible:border-[#c23055] focus-visible:ring-3 focus-visible:ring-[#c23055]/25 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
