"use client";
import { useState } from "react";
import { MapPin, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "./ui/command";
type City = { city: string; province?: string };
function region(p: string) {
  if (/Jawa|Jakarta|Yogyakarta|Banten/i.test(p)) return "Jawa";
  if (/Kalimantan/i.test(p)) return "Kalimantan";
  if (/Sulawesi|Gorontalo/i.test(p)) return "Sulawesi";
  if (/Bali|Nusa Tenggara/i.test(p)) return "Bali & Nusa Tenggara";
  if (/Maluku|Papua/i.test(p)) return "Maluku & Papua";
  return p ? "Sumatera" : "Wilayah";
}
export function CityPicker({
  cities,
  value,
  onChange,
}: {
  cities: City[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const province = cities.find((c) => c.city === value)?.province;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="city-trigger"
        role="combobox"
        aria-expanded={open}
        aria-label={`Pilih Kota (48 Wilayah): ${value}`}
      >
        <MapPin size={17} />
        {value}
        {province && " · " + province}
        <ChevronsUpDown size={15} />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="city-menu">
        <Command>
          <CommandInput placeholder="Cari kota atau provinsi…" />
          <CommandList>
            <CommandEmpty>Kota tidak ditemukan.</CommandEmpty>
            {[
              "Wilayah",
              "Jawa",
              "Sumatera",
              "Kalimantan",
              "Sulawesi",
              "Bali & Nusa Tenggara",
              "Maluku & Papua",
            ]
              .filter((r) => cities.some((c) => region(c.province ?? "") === r))
              .map((r) => (
                <CommandGroup heading={r} key={r}>
                  {cities
                    .filter((c) => region(c.province ?? "") === r)
                    .map((c) => (
                      <CommandItem
                        key={c.city}
                        data-checked={value === c.city}
                        value={c.city + " " + (c.province ?? "")}
                        onSelect={() => {
                          onChange(c.city);
                          setOpen(false);
                        }}
                      >
                        <span>
                          {c.city}
                          <small>{c.province}</small>
                        </span>
                      </CommandItem>
                    ))}
                </CommandGroup>
              ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
