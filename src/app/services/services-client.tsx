"use client";

import { useState } from "react";
import type { ServiceDto } from "@/lib/types";
import { ServiceCard } from "@/components/service-card";
import { SearchIcon } from "@/components/icons";

export function ServicesClient({
  services,
  businessName,
}: {
  services: ServiceDto[];
  businessName: string;
}) {
  const [query, setQuery] = useState("");
  const filtered = services.filter((service) =>
    service.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div>
      <h1 className="text-2xl font-extrabold md:text-3xl">Services</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
        {services.length} service{services.length === 1 ? "" : "s"} at{" "}
        {businessName}. Prices are paid at the venue.
      </p>
      <div className="relative mt-5 max-w-md">
        <span
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
          style={{ color: "var(--dim)" }}
        >
          <SearchIcon size={18} />
        </span>
        <input
          className="field"
          style={{ paddingLeft: 44 }}
          placeholder="Search services"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search services"
        />
      </div>
      {filtered.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
          <p style={{ color: "var(--dim)" }}>No services found.</p>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() => setQuery("")}
          >
            Show All
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      )}
    </div>
  );
}
