import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full rounded-[12px] border border-[rgba(90,58,66,0.22)] bg-[#fffafc] px-4 py-3 text-base text-[#3d232a] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#5a3a42]/45 focus-visible:border-[#c23055] focus-visible:ring-2 focus-visible:ring-[#c23055]/25 outline-none transition-[border-color,box-shadow] duration-200",
        className
      )}
      {...props}
    />
  )
}

export { Input }
