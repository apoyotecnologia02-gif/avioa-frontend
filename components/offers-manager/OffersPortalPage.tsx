"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Card, CardContent } from "../ui/card";
import { HunterCatalog } from "./catalog/HunterCatalog";
import { BookOpen, Plane } from "lucide-react";
import { OffersWorkspaceProvider } from "./OffersWorkspaceProvider";
import { ProductOffersGallery } from "./gallery/ProductOffersGallery";

export function OffersPortalPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryTab = searchParams.get("tab") === "catalogo" ? "catalogo" : "vitrina";
  const [activeTab, setActiveTab] = useState(queryTab);
  useEffect(() => setActiveTab(queryTab), [queryTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value === "catalogo" ? "catalogo" : "vitrina");
    router.replace(`${pathname}?tab=${value}`, { scroll: false });
  };

  return (
    <OffersWorkspaceProvider>
      <main className="mx-auto w-full max-w-[1600px] space-y-3 p-3 md:p-4 lg:p-5">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight md:text-2xl">Catálogo ofertas</h1>
          <div className="flex shrink-0 items-center gap-2 text-primary" aria-hidden="true">
            <Plane className="size-4" />
            <BookOpen className="size-4" />
          </div>
        </header>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList aria-label="Secciones del catálogo" className="grid h-auto w-full grid-cols-2 rounded-lg border bg-muted/50 p-1 sm:w-fit">
            <TabsTrigger value="vitrina" className="min-h-9 min-w-0 gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <Plane className="size-4 shrink-0" />
              <span className="min-w-0 whitespace-normal text-center text-xs font-semibold leading-tight sm:text-sm">Tarifario PRODUCTO</span>
            </TabsTrigger>
            <TabsTrigger value="catalogo" className="min-h-9 min-w-0 gap-2 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <BookOpen className="size-4 shrink-0" />
              <span className="min-w-0 whitespace-normal text-center text-xs font-semibold leading-tight sm:text-sm">Cazador automatizado</span>
            </TabsTrigger>
          </TabsList>

          {/* Keep both modules mounted so changing tabs preserves their work and filters. */}
          <TabsContent value="vitrina" forceMount className="mt-3 data-[state=inactive]:hidden">
            <Card className="overflow-hidden border-border/70 py-0 shadow-sm">
              <CardContent className="p-3 md:p-4">
                <ProductOffersGallery embedded />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="catalogo" forceMount className="mt-3 data-[state=inactive]:hidden">
            <Card className="overflow-hidden border-border/70 py-0 shadow-sm">
              <CardContent className="p-3 md:p-4">
                <HunterCatalog active={activeTab === "catalogo"} onOpenOffer={() => handleTabChange("vitrina")} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </OffersWorkspaceProvider>
  );
}
