import Image from "next/image";
import KreddtIcon from "../../assets/icons/Kreddt-icon.svg";

export function KreddtLogo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <Image src={KreddtIcon} alt="" aria-hidden="true" className="h-6 w-auto" />
      <span className="font-heading text-xl font-semibold tracking-tight text-primary-strong">
        Kreddt
      </span>
    </span>
  );
}
