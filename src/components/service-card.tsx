import Link from "next/link";
import type { ServiceDto } from "@/lib/types";
import { formatDuration, formatRupiah } from "@/lib/format";
import { ClockIcon, ScissorsIcon } from "./icons";

export function ServiceCard({ service }: { service: ServiceDto }) {
  return (
    <article className="card overflow-hidden">
      {service.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={service.imageUrl}
          alt={service.name}
          className="h-44 w-full object-cover md:h-52"
          loading="lazy"
        />
      ) : (
        <div
          className="flex h-44 w-full items-center justify-center md:h-52"
          style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
        >
          <ScissorsIcon size={44} />
        </div>
      )}
      <div className="card relative z-10 mx-3 -mt-8 mb-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-extrabold">{service.name}</h3>
          <span
            className="font-extrabold whitespace-nowrap"
            style={{ color: "var(--accent-strong)" }}
          >
            {formatRupiah(service.price)}
          </span>
        </div>
        {service.description ? (
          <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
            {service.description}
          </p>
        ) : null}
        <div className="mt-3 flex items-center justify-between gap-3">
          <span
            className="inline-flex items-center gap-1.5 text-sm font-semibold"
            style={{ color: "var(--dim)" }}
          >
            <ClockIcon size={15} />
            {formatDuration(service.durationMin)}
          </span>
          <Link
            href={`/book?service=${service.id}`}
            className="btn-primary"
            style={{ padding: "0.55rem 1.25rem", minHeight: 40 }}
          >
            Book
          </Link>
        </div>
      </div>
    </article>
  );
}
