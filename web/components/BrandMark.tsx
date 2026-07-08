import Image from "next/image"

type BrandMarkProps = {
  className?: string
}

export default function BrandMark({ className = "h-10 w-10" }: BrandMarkProps) {
  return (
    <Image
      src="/logo.png"
      alt=""
      aria-hidden="true"
      width={96}
      height={96}
      draggable={false}
      className={`${className} shrink-0 select-none object-contain`}
    />
  )
}
